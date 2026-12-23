import type { ClientSession } from "mongoose";
import { countActiveApiKeys } from "../apiKeys";
import type { Integration } from "../apiKeys";
import { assertProjectExists, findEnvironmentIdByName } from "../projects";
import { toEventResponse } from "./events.dto";
import EventModel from "./events.model";
import type { ConnectionStatus, Event, EventAck, EventInput, EventStats } from "./events.types";

// An app that sent an event in the last 24 hours counts as connected.
export const CONNECTED_WITHIN_MS = 24 * 60 * 60 * 1000;

// waiting: no event yet. connected: a recent event. inactive: events came, but not lately.
export const getConnectionStatus = (lastEventReceivedAt: Date | null, now: Date = new Date()): ConnectionStatus => {
  if (!lastEventReceivedAt) return "waiting";
  return now.getTime() - lastEventReceivedAt.getTime() <= CONNECTED_WITHIN_MS ? "connected" : "inactive";
};

// Only a receipt goes back: the sender does not need its event again.
export const createEvent = async (integration: Pick<Integration, "id" | "projectId">, input: EventInput): Promise<EventAck> => {
  await assertProjectExists(integration.projectId);
  const environmentId = input.environment ? await findEnvironmentIdByName(integration.projectId, input.environment) : null;
  const receivedAt = new Date();
  const saved = await EventModel.create({
    ...input,
    timestamp: input.timestamp ?? receivedAt,
    projectId: integration.projectId,
    apiKeyId: integration.id,
    environmentId,
    receivedAt,
  });
  return { id: String(saved._id), status: "received" };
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
  const [totalEvents, latest, activeApiKeys] = await Promise.all([
    EventModel.countDocuments({ projectId }),
    EventModel.findOne({ projectId }, { receivedAt: 1 }).sort({ receivedAt: -1, _id: -1 }).lean(),
    countActiveApiKeys(projectId),
  ]);
  const last = latest?.receivedAt ?? null;
  return {
    totalEvents,
    lastEventReceivedAt: last ? last.toISOString() : null,
    activeApiKeys,
    connectionStatus: getConnectionStatus(last),
  };
};
