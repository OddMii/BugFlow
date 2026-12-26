import type { ClientSession } from "mongoose";
import { findActiveApiKeyIds } from "../apiKeys";
import type { Integration } from "../apiKeys";
import { assertIncidentExists, incidentExists, upsertAutomaticIncident } from "../incidents";
import type { IncidentEvent } from "../incidents";
import { assertProjectExists, findEnvironmentIdByName } from "../projects";
import { retry } from "../../shared/retry";
import { toEventResponse } from "./events.dto";
import { createFingerprint } from "./events.fingerprint";
import EventModel from "./events.model";
import { normalizeMessage } from "./events.normalize";
import type { ConnectionStatus, Event, EventAck, EventInput, EventPage, EventStats } from "./events.types";

export const getConnectionStatus = (activeApiKeys: number, hasEventFromActiveKey: boolean): ConnectionStatus => {
  if (activeApiKeys === 0) return "offline";
  return hasEventFromActiveKey ? "connected" : "awaiting_first_event";
};

// Short waits, because the app that sent the event is waiting for the answer.
const LINK_RETRY_DELAYS_MS = [100, 300];

const linkToIncident = async (eventId: string, incidentId: string) => {
  await EventModel.updateOne({ _id: eventId }, { $set: { incidentId } });
  if (!(await incidentExists(incidentId))) {
    await EventModel.updateOne({ _id: eventId, incidentId }, { $unset: { incidentId: "" } });
  }
};

// The event is already saved, so a failure here must not make the app send it again.
const reportToIncidents = async (event: IncidentEvent) => {
  try {
    const incidentId = await upsertAutomaticIncident(event);
    // Only the link is tried again: repeating the upsert could count the event twice.
    if (incidentId) await retry(() => linkToIncident(event.id, incidentId), LINK_RETRY_DELAYS_MS);
  } catch (error) {
    console.error(`Event ${event.id} was saved, but adding it to an incident failed:`, error instanceof Error ? error.message : error);
  }
};

// Only a receipt goes back: the sender does not need its event again.
export const createEvent = async (integration: Pick<Integration, "id" | "projectId">, input: EventInput): Promise<EventAck> => {
  await assertProjectExists(integration.projectId);
  const environmentId = input.environment ? await findEnvironmentIdByName(integration.projectId, input.environment) : null;
  const receivedAt = new Date();
  const fingerprint = createFingerprint({ ...input, projectId: integration.projectId, environmentId });
  const saved = await EventModel.create({
    ...input,
    timestamp: input.timestamp ?? receivedAt,
    projectId: integration.projectId,
    apiKeyId: integration.id,
    environmentId,
    fingerprint,
    receivedAt,
  });
  const id = String(saved._id);
  await reportToIncidents({
    id,
    projectId: integration.projectId,
    environmentId,
    fingerprint,
    message: input.message,
    normalizedMessage: normalizeMessage(input.message),
    statusCode: input.statusCode,
    receivedAt,
  });
  return { id, status: "received" };
};

export const deleteEventsOfProject = async (projectId: string, session?: ClientSession) => {
  await EventModel.deleteMany({ projectId }, { session });
};

// Called when an incident is deleted: its events stay, only the link goes.
export const unlinkEventsOfIncident = async (incidentId: string, session?: ClientSession) => {
  await EventModel.updateMany({ incidentId }, { $unset: { incidentId: "" } }, { session });
};

// Called when environments are removed: the events lose the link, but keep the name the app sent.
export const clearDeletedEnvironments = async (projectId: string, environmentIds: string[]) => {
  await EventModel.updateMany({ projectId, environmentId: { $in: environmentIds } }, { $set: { environmentId: null } });
};

// Newest first by receivedAt; _id breaks a tie so the order is always the same.
export const listRecentEvents = async (projectId: string, limit: number): Promise<Event[]> => {
  await assertProjectExists(projectId);
  const stored = await EventModel.find({ projectId }).sort({ receivedAt: -1, _id: -1 }).limit(limit).lean();
  return stored.map(toEventResponse);
};

export const listIncidentEvents = async (incidentId: string, page: number, limit: number): Promise<EventPage> => {
  await assertIncidentExists(incidentId);
  const [stored, total] = await Promise.all([
    EventModel.find({ incidentId }).sort({ receivedAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    EventModel.countDocuments({ incidentId }),
  ]);
  return { events: stored.map(toEventResponse), page, limit, total };
};

export const getEventStats = async (projectId: string): Promise<EventStats> => {
  await assertProjectExists(projectId);
  const [totalEvents, latest, activeKeyIds] = await Promise.all([
    EventModel.countDocuments({ projectId }),
    EventModel.findOne({ projectId }, { receivedAt: 1 }).sort({ receivedAt: -1, _id: -1 }).lean(),
    findActiveApiKeyIds(projectId),
  ]);
  const fromActiveKey = activeKeyIds.length > 0 && (await EventModel.exists({ projectId, apiKeyId: { $in: activeKeyIds } })) !== null;
  const last = latest?.receivedAt ?? null;
  return {
    totalEvents,
    lastEventReceivedAt: last ? last.toISOString() : null,
    activeApiKeys: activeKeyIds.length,
    connectionStatus: getConnectionStatus(activeKeyIds.length, fromActiveKey),
  };
};
