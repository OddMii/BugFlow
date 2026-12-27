import type { ClientSession, QueryFilter, UpdateQuery } from "mongoose";
import { reserveIncidentNumber } from "../projects";
import { isDuplicateKeyError } from "../../shared/database/isDuplicateKeyError";
import { toAutomaticIncident } from "./incidents.automatic";
import type { IncidentEvent } from "./incidents.automatic";
import IncidentModel from "./incidents.model";
import type { Incident } from "./incidents.model";

const REOPENED_NOTE = "A new matching error was received.";

const openingIncidents = new Map<string, Promise<void>>();

const matchingIncident = ({ projectId, fingerprint }: IncidentEvent) => ({ projectId, fingerprint, source: "automatic" as const });

const occurrenceUpdate = ({ receivedAt }: IncidentEvent) => ({
  $inc: { occurrenceCount: 1 },
  $min: { firstSeenAt: receivedAt },
  $max: { lastSeenAt: receivedAt },
});

const reopeningUpdate = () => ({
  $unset: { resolvedAt: "", resolutionNote: "" },
  $push: {
    statusHistory: {
      previousStatus: "resolved" as const,
      newStatus: "open" as const,
      changedAt: new Date(),
      triggeredBy: "system" as const,
      note: REOPENED_NOTE,
    },
  },
});

// Counts the event on its incident, and reopens a resolved one in the same atomic update. False when there is no incident.
const trackOccurrence = async (event: IncidentEvent, session?: ClientSession): Promise<boolean> => {
  const { receivedAt } = event;
  const filter = matchingIncident(event);
  const occurrence = occurrenceUpdate(event);
  const reopening = { ...occurrence, ...reopeningUpdate() };
  const isLatest = { lastSeenAt: { $lte: receivedAt } };
  const isLate = { lastSeenAt: { $gt: receivedAt } };
  const cameBack = { status: "resolved" as const, resolvedAt: { $lt: receivedAt } };
  const latestEvent = { latestEventId: event.id };
  const reopened = { status: "open" as const };

  // At most one update matches, so the event is counted once. Only the latest event also sets latestEventId.
  const updates: [QueryFilter<Incident>, UpdateQuery<Incident>][] = [
    [{ ...filter, ...isLatest, $nor: [cameBack] }, { ...occurrence, $set: latestEvent }],
    [{ ...filter, ...isLate, $nor: [cameBack] }, occurrence],
    // The filter needs a resolved status, so only one of several events can reopen.
    [{ ...filter, ...isLatest, ...cameBack }, { ...reopening, $set: { ...reopened, ...latestEvent } }],
    [{ ...filter, ...isLate, ...cameBack }, { ...reopening, $set: reopened }],
  ];
  for (const [match, update] of updates) {
    const { matchedCount } = await IncidentModel.updateOne(match, update, { session });
    if (matchedCount > 0) return true;
  }
  return false;
};

export const reopenIfSeenAfter = (id: string, resolvedAt: Date) =>
  IncidentModel.findOneAndUpdate(
    { _id: id, status: "resolved", resolvedAt, lastSeenAt: { $gt: resolvedAt } },
    { ...reopeningUpdate(), $set: { status: "open" } },
    { new: true },
  );

const openIncident = async (event: IncidentEvent, session?: ClientSession) => {
  if (await trackOccurrence(event, session)) return;
  const number = await reserveIncidentNumber(event.projectId, session);
  try {
    const { upsertedCount } = await IncidentModel.updateOne(
      matchingIncident(event),
      { $setOnInsert: { ...toAutomaticIncident(event), number } },
      { upsert: true, runValidators: true, session },
    );
    if (upsertedCount === 0) await trackOccurrence(event, session);
  } catch (error) {
    if (session || !isDuplicateKeyError(error) || !(await trackOccurrence(event))) throw error;
  }
};

const trackOrOpen = async (event: IncidentEvent) => {
  const key = `${event.projectId}:${event.fingerprint}`;
  while (!(await trackOccurrence(event))) {
    const opening = openingIncidents.get(key);
    if (!opening) {
      const work = openIncident(event).finally(() => openingIncidents.delete(key));
      openingIncidents.set(key, work);
      await work;
      break;
    }
    await opening.catch(() => undefined);
  }
};

export const upsertAutomaticIncident = async (event: IncidentEvent, session?: ClientSession): Promise<string | null> => {
  if (session) await openIncident(event, session);
  else await trackOrOpen(event);
  const incident = await IncidentModel.findOne(matchingIncident(event), { _id: 1 }, { session }).lean();
  return incident ? String(incident._id) : null;
};
