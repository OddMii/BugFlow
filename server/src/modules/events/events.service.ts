import { Types } from "mongoose";
import type { ClientSession } from "mongoose";
import { findActiveApiKeyIds } from "../apiKeys";
import type { Integration } from "../apiKeys";
import { assertIncidentExists, findIncidentNumbers, incidentExists, upsertAutomaticIncident } from "../incidents";
import type { IncidentEvent } from "../incidents";
import { assertProjectExists, findEnvironmentIdByName } from "../projects";
import { isDuplicateKeyError } from "../../shared/database/isDuplicateKeyError";
import { runInTransaction } from "../../shared/database/transaction";
import { toPaginatedResponse } from "../../shared/http/pagination";
import { retry } from "../../shared/retry";
import { toEventResponse, toIncidentEventResponse } from "./events.dto";
import { createFingerprint } from "./events.fingerprint";
import EventModel from "./events.model";
import { normalizeMessage } from "./events.normalize";
import type { ConnectionStatus, EventAck, EventInput, EventSort, EventStats, IncidentEventItem, IncidentEventsResponse, RecentEvent } from "./events.types";

export const getConnectionStatus = (activeApiKeys: number, hasEventFromActiveKey: boolean): ConnectionStatus => {
  if (activeApiKeys === 0) return "offline";
  return hasEventFromActiveKey ? "connected" : "awaiting_first_event";
};

// Short waits, because the app that sent the event is waiting for the answer.
const RETRY_DELAYS_MS = [100, 300];

const logFailure = (text: string, error: unknown) => console.error(text, error instanceof Error ? error.message : error);

// Everything about the event that is known before its incident.
const prepareEvent = async (integration: Pick<Integration, "id" | "projectId">, input: EventInput) => {
  const { projectId } = integration;
  await assertProjectExists(projectId);
  const environmentId = input.environment ? await findEnvironmentIdByName(projectId, input.environment) : null;
  const receivedAt = new Date();
  const event = {
    ...input,
    _id: String(new Types.ObjectId()),
    timestamp: input.timestamp ?? receivedAt,
    projectId,
    apiKeyId: integration.id,
    environmentId,
    fingerprint: createFingerprint({ ...input, projectId, environmentId }),
    receivedAt,
  };
  // Checked first, so an event that cannot be saved is never counted.
  await new EventModel(event).validate();
  return event;
};

type PreparedEvent = Awaited<ReturnType<typeof prepareEvent>>;

const toIncidentEvent = (event: PreparedEvent): IncidentEvent => ({
  id: event._id,
  projectId: event.projectId,
  environmentId: event.environmentId,
  fingerprint: event.fingerprint,
  message: event.message,
  normalizedMessage: normalizeMessage(event.message),
  statusCode: event.statusCode,
  receivedAt: event.receivedAt,
});

const withIncident = (event: PreparedEvent, incidentId: string | null) => ({ ...event, ...(incidentId && { incidentId }) });

const saveEvent = (event: PreparedEvent, incidentId: string | null) =>
  retry(async () => {
    try {
      await EventModel.create(withIncident(event, incidentId));
    } catch (error) {
      if (!isDuplicateKeyError(error)) throw error;
    }
  }, RETRY_DELAYS_MS);

const removeBrokenLink = async (eventId: string, incidentId: string) => {
  try {
    await retry(async () => {
      if (await incidentExists(incidentId)) return;
      await EventModel.updateOne({ _id: eventId, incidentId }, { $unset: { incidentId: "" } });
    }, RETRY_DELAYS_MS);
  } catch (error) {
    logFailure(`Event ${eventId} was saved, but checking its incident failed:`, error);
  }
};

const saveWithoutIncident = async (event: PreparedEvent, error: unknown) => {
  logFailure(`Adding event ${event._id} to an incident failed:`, error);
  await saveEvent(event, null);
  return null;
};

const storeStepByStep = async (event: PreparedEvent) => {
  let incidentId: string | null;
  try {
    incidentId = await upsertAutomaticIncident(toIncidentEvent(event));
  } catch (error) {
    return saveWithoutIncident(event, error);
  }
  await saveEvent(event, incidentId);
  if (incidentId) await removeBrokenLink(event._id, incidentId);
  return incidentId;
};

const storeEvent = async (event: PreparedEvent): Promise<string | null> => {
  let isIncidentStep = false;
  const store = () =>
    runInTransaction(async (session) => {
      isIncidentStep = false;
      if (!session) return storeStepByStep(event);
      isIncidentStep = true;
      const incidentId = await upsertAutomaticIncident(toIncidentEvent(event), session);
      isIncidentStep = false;
      await EventModel.create([withIncident(event, incidentId)], { session });
      return incidentId;
    });
  try {
    return await store().catch((error: unknown) => (isDuplicateKeyError(error) ? store() : Promise.reject(error)));
  } catch (error) {
    if (!isIncidentStep) throw error;
    return saveWithoutIncident(event, error);
  }
};

// Only a receipt goes back: the sender does not need its event again.
export const createEvent = async (integration: Pick<Integration, "id" | "projectId">, input: EventInput): Promise<EventAck> => {
  const event = await prepareEvent(integration, input);
  const incidentId = await storeEvent(event);
  return { id: event._id, status: "received", receivedAt: event.receivedAt.toISOString(), incidentId };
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
export const listRecentEvents = async (projectId: string, limit: number): Promise<RecentEvent[]> => {
  await assertProjectExists(projectId);
  const stored = await EventModel.find({ projectId }).sort({ receivedAt: -1, _id: -1 }).limit(limit).lean();
  const events = stored.map(toEventResponse);
  const incidentIds = [...new Set(events.flatMap(({ incidentId }) => incidentId ?? []))];
  const numbers = await findIncidentNumbers(incidentIds);
  return events.map(({ incidentId, ...event }) => {
    const incidentNumber = incidentId && numbers.get(incidentId);
    return incidentNumber ? { ...event, incidentId, incidentNumber } : event;
  });
};

// _id breaks a tie between equal dates, so no event is repeated or skipped between pages.
const SORT_ORDERS: Record<EventSort, Record<"receivedAt" | "_id", 1 | -1>> = {
  newest: { receivedAt: -1, _id: -1 },
  oldest: { receivedAt: 1, _id: 1 },
};

export const listIncidentEvents = async (
  incidentId: string,
  page: number,
  limit: number,
  sort: EventSort,
): Promise<IncidentEventsResponse> => {
  await assertIncidentExists(incidentId);
  const [stored, total] = await Promise.all([
    EventModel.find({ incidentId }).sort(SORT_ORDERS[sort]).skip((page - 1) * limit).limit(limit).lean(),
    EventModel.countDocuments({ incidentId }),
  ]);
  return toPaginatedResponse(stored.map(toIncidentEventResponse), page, limit, total);
};

export const findIncidentEvent = async (incidentId: string, eventId: string): Promise<IncidentEventItem | null> => {
  const stored = await EventModel.findOne({ _id: eventId, incidentId }).lean();
  return stored ? toIncidentEventResponse(stored) : null;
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
