import type { ClientSession, SortOrder } from "mongoose";
import { assertProjectEnvironment, reserveIncidentNumber } from "../projects";
import { runInTransaction } from "../../shared/database/transaction";
import { ConflictError, NotFoundError } from "../../shared/http/httpErrors";
import { reopenIfSeenAfter } from "./incidents.automatic.service";
import { toIncidentDetails } from "./incidents.dto";
import type { LatestEvent } from "./incidents.dto";
import IncidentModel, { INCIDENT_SEVERITIES } from "./incidents.model";
import type { IncidentDocument } from "./incidents.model";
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

type LatestEventFinder = (incidentId: string, eventId: string) => Promise<LatestEvent | null>;
let findLatestEvent: LatestEventFinder = async () => null;

export const setLatestEventFinder = (finder: LatestEventFinder) => {
  findLatestEvent = finder;
};

export const getIncidentDetails = async (id: string) => {
  const incident = await getIncident(id);
  const { source, latestEventId } = incident;
  const latestEvent = source === "automatic" && latestEventId ? await findLatestEvent(id, String(latestEventId)) : null;
  return toIncidentDetails(incident.toJSON(), latestEvent);
};

export const incidentExists = async (id: string) => (await IncidentModel.exists({ _id: id })) !== null;

export const assertIncidentExists = async (id: string) => {
  if (!(await incidentExists(id))) throw new NotFoundError("Incident");
};

// The BUG number of each incident that still exists, by incident id.
export const findIncidentNumbers = async (ids: string[]): Promise<Map<string, number>> => {
  const found = await IncidentModel.find({ _id: { $in: ids } }, { number: 1 }).lean();
  return new Map(found.map(({ _id, number }) => [String(_id), number]));
};

export const createIncident = async ({ projectId, ...fields }: CreateIncidentInput) => {
  if (fields.environmentId) await assertProjectEnvironment(projectId, fields.environmentId);
  // If saving fails after this, the number is simply skipped. Numbers are never reused.
  const number = await reserveIncidentNumber(projectId);
  return IncidentModel.create({ ...fields, projectId, number });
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
  if (updated) {
    const seenAfter = resolving && updated.lastSeenAt && updated.lastSeenAt > now;
    return (seenAfter && (await reopenIfSeenAfter(id, now))) || updated;
  }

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
