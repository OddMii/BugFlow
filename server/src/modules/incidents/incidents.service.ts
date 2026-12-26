import type { ClientSession, QueryFilter, SortOrder, UpdateQuery } from "mongoose";
import { assertProjectEnvironment, reserveIncidentNumber } from "../projects";
import { runInTransaction } from "../../shared/database/transaction";
import { ConflictError, NotFoundError } from "../../shared/http/httpErrors";
import { toAutomaticIncident } from "./incidents.automatic";
import type { IncidentEvent } from "./incidents.automatic";
import IncidentModel, { INCIDENT_SEVERITIES } from "./incidents.model";
import type { Incident, IncidentDocument } from "./incidents.model";
import { UNKNOWN_ENVIRONMENT } from "./incidents.schemas";
import type {
  ChangeStatusInput,
  CreateIncidentInput,
  ListIncidentsQuery,
  UpdateIncidentInput,
} from "./incidents.schemas";

type Status = IncidentDocument["status"];

const STATUS_TRANSITIONS: Record<Status, readonly Status[]> = {
  open: ["investigating", "resolved"],
  investigating: ["open", "resolved"],
  resolved: ["open"],
};

const SORTS: Record<ListIncidentsQuery["sort"], Record<string, SortOrder>> = {
  updated: { updatedAt: -1 },
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  "severity-desc": { updatedAt: -1 },
  "severity-asc": { updatedAt: -1 },
};

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const severityRank = (incident: { severity: string }) =>
  INCIDENT_SEVERITIES.indexOf(incident.severity as (typeof INCIDENT_SEVERITIES)[number]);

export const listIncidents = async ({ projectId, search, status, severity, category, environment, sort }: ListIncidentsQuery) => {
  const incidents = await IncidentModel.find({
    projectId,
    ...(search && { title: { $regex: escapeRegExp(search), $options: "i" } }),
    ...(status && { status }),
    ...(severity && { severity }),
    ...(category && { category }),
    ...(environment && { environmentId: environment === UNKNOWN_ENVIRONMENT ? null : environment }),
  })
    // _id keeps the order stable when two incidents have the same date.
    .sort({ ...SORTS[sort], _id: 1 });

  // Array.sort keeps the date order inside the same severity.
  if (sort === "severity-desc") return incidents.sort((a, b) => severityRank(b) - severityRank(a));
  if (sort === "severity-asc") return incidents.sort((a, b) => severityRank(a) - severityRank(b));
  return incidents;
};

export const getIncident = async (id: string) => {
  const incident = await IncidentModel.findById(id);
  if (!incident) throw new NotFoundError("Incident");
  return incident;
};

export const incidentExists = async (id: string) => (await IncidentModel.exists({ _id: id })) !== null;

export const assertIncidentExists = async (id: string) => {
  if (!(await incidentExists(id))) throw new NotFoundError("Incident");
};

export const createIncident = async ({ projectId, ...fields }: CreateIncidentInput) => {
  if (fields.environmentId) await assertProjectEnvironment(projectId, fields.environmentId);
  // If saving fails after this, the number is simply skipped. Numbers are never reused.
  const number = await reserveIncidentNumber(projectId);
  return IncidentModel.create({ ...fields, projectId, number });
};

const isDuplicateKeyError = (error: unknown) => error instanceof Error && "code" in error && error.code === 11000;

// Incidents being opened right now: other events of the same error wait, so only one BUG number is used.
const openingIncidents = new Map<string, Promise<void>>();

const REOPENED_NOTE = "A new matching error was received.";

export const upsertAutomaticIncident = async (event: IncidentEvent): Promise<string | null> => {
  const filter = { projectId: event.projectId, fingerprint: event.fingerprint, source: "automatic" as const };
  const { receivedAt } = event;
  const occurrence = { $inc: { occurrenceCount: 1 }, $min: { firstSeenAt: receivedAt }, $max: { lastSeenAt: receivedAt } };
  const isLatest = { lastSeenAt: { $lte: receivedAt } };
  const isLate = { lastSeenAt: { $gt: receivedAt } };
  const cameBack = { status: "resolved" as const, resolvedAt: { $lt: receivedAt } };

  // Each update counts the event once, and at most one of them matches.
  const updateExisting = async () => {
    const latestEvent = { latestEventId: event.id };
    const reopened = { status: "open" as const };
    const reopening = {
      ...occurrence,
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
    };
    // Only the latest event also sets latestEventId.
    const updates: [QueryFilter<Incident>, UpdateQuery<Incident>][] = [
      [{ ...filter, ...isLatest, $nor: [cameBack] }, { ...occurrence, $set: latestEvent }],
      [{ ...filter, ...isLate, $nor: [cameBack] }, occurrence],
      // The filter needs a resolved status, so only one of several events can reopen.
      [{ ...filter, ...isLatest, ...cameBack }, { ...reopening, $set: { ...reopened, ...latestEvent } }],
      [{ ...filter, ...isLate, ...cameBack }, { ...reopening, $set: reopened }],
    ];
    for (const [match, update] of updates) {
      const { matchedCount } = await IncidentModel.updateOne(match, update);
      if (matchedCount > 0) return true;
    }
    return false;
  };

  const openIncident = async () => {
    if (await updateExisting()) return;
    const number = await reserveIncidentNumber(event.projectId);
    try {
      const { upsertedCount } = await IncidentModel.updateOne(
        filter,
        { $setOnInsert: { ...toAutomaticIncident(event), number } },
        { upsert: true, runValidators: true },
      );
      // Another server opened the incident first, so this event still has to be counted.
      if (upsertedCount === 0) await updateExisting();
    } catch (error) {
      if (!isDuplicateKeyError(error) || !(await updateExisting())) throw error;
    }
  };

  const key = `${event.projectId}:${event.fingerprint}`;
  while (!(await updateExisting())) {
    const opening = openingIncidents.get(key);
    if (!opening) {
      const work = openIncident().finally(() => openingIncidents.delete(key));
      openingIncidents.set(key, work);
      await work;
      break;
    }
    await opening.catch(() => undefined);
  }
  const incident = await IncidentModel.findOne(filter, { _id: 1 }).lean();
  return incident ? String(incident._id) : null;
};

export const updateIncident = async (id: string, input: UpdateIncidentInput) => {
  const incident = await getIncident(id);
  if (incident.status === "resolved") throw new ConflictError("A resolved incident cannot be edited. Reopen it first");
  if (input.environmentId) await assertProjectEnvironment(String(incident.projectId), input.environmentId);
  // set() + save() runs every schema rule on the whole incident, not only on the changed fields.
  incident.set(input);
  return incident.save();
};

// The only way a user changes a status; status, resolution and history are written in one atomic update.
export const changeIncidentStatus = async (id: string, { status, resolutionNote }: ChangeStatusInput) => {
  const incident = await getIncident(id);
  const previousStatus = incident.status;
  if (!STATUS_TRANSITIONS[previousStatus].includes(status)) {
    throw new ConflictError(`An incident cannot change from ${previousStatus} to ${status}`);
  }

  const now = new Date();
  const note = resolutionNote || undefined;
  const resolving = status === "resolved";
  // The filter repeats the checked status, so a concurrent change matches nothing and writes nothing.
  const updated = await IncidentModel.findOneAndUpdate(
    { _id: id, status: previousStatus },
    {
      $set: { status, ...(resolving && { resolvedAt: now, ...(note && { resolutionNote: note }) }) },
      ...(!resolving && { $unset: { resolvedAt: "", resolutionNote: "" } }),
      $push: {
        statusHistory: { previousStatus, newStatus: status, changedAt: now, triggeredBy: "user", ...(note && { note }) },
      },
    },
    { new: true },
  );
  if (updated) return updated;

  // No match: deleted or changed since we read it.
  await assertIncidentExists(id);
  throw new ConflictError("The incident status was changed by someone else. Reload and try again");
};

type IncidentDeletedListener = (incidentId: string, session?: ClientSession) => Promise<void>;
const incidentDeletedListeners: IncidentDeletedListener[] = [];

export const onIncidentDeleted = (listener: IncidentDeletedListener) => {
  incidentDeletedListeners.push(listener);
  return () => {
    incidentDeletedListeners.splice(incidentDeletedListeners.indexOf(listener), 1);
  };
};

const notifyIncidentDeleted = async (id: string, session?: ClientSession) => {
  for (const listener of incidentDeletedListeners) await listener(id, session);
};

export const deleteIncident = async (id: string) => {
  await runInTransaction(async (session) => {
    await notifyIncidentDeleted(id, session);
    const incident = await IncidentModel.findByIdAndDelete(id, { session });
    if (!incident) throw new NotFoundError("Incident");
  });
  try {
    await notifyIncidentDeleted(id);
  } catch (error) {
    console.error(`Cleanup after deleting incident ${id} failed:`, error instanceof Error ? error.message : error);
  }
};

// Called when a project is deleted: its incidents have nowhere to live anymore.
export const deleteIncidentsOfProject = async (projectId: string, session?: ClientSession) => {
  await IncidentModel.deleteMany({ projectId }, { session });
};

// Called when environments are removed from a project: their incidents now have an unknown environment.
export const clearDeletedEnvironments = async (projectId: string, environmentIds: string[]) => {
  // timestamps: false, because the user did not edit these incidents, so "last updated" stays as it was.
  await IncidentModel.updateMany(
    { projectId, environmentId: { $in: environmentIds } },
    { $set: { environmentId: null } },
    { timestamps: false },
  );
};
