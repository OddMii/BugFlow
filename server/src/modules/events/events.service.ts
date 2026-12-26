import type { ClientSession } from "mongoose";
import { findActiveApiKeyIds } from "../apiKeys";
import type { Integration } from "../apiKeys";
import { upsertAutomaticIncident } from "../incidents";
import type { IncidentEvent } from "../incidents";
import { assertProjectExists, findEnvironmentIdByName } from "../projects";
import { toEventResponse } from "./events.dto";
import { createFingerprint } from "./events.fingerprint";
import EventModel from "./events.model";
import { normalizeMessage } from "./events.normalize";
import type { ConnectionStatus, Event, EventAck, EventInput, EventStats } from "./events.types";

export const getConnectionStatus = (activeApiKeys: number, hasEventFromActiveKey: boolean): ConnectionStatus => {
  if (activeApiKeys === 0) return "offline";
  return hasEventFromActiveKey ? "connected" : "awaiting_first_event";
};

// The event is already saved, so a failure here must not make the app send it again.
const reportToIncidents = async (event: IncidentEvent) => {
  try {
    await upsertAutomaticIncident(event);
  } catch (error) {
    console.error(`No incident was created or updated for event ${event.id}:`, error instanceof Error ? error.message : error);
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
