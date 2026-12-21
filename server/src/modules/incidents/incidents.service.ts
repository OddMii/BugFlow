import type { SortOrder } from "mongoose";
import { assertProjectEnvironment, reserveIncidentNumber } from "../projects";
import { ConflictError, NotFoundError } from "../../shared/http/httpErrors";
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

// Same rules as the client. Once resolved, an incident can only be reopened.
const STATUS_TRANSITIONS: Record<Status, readonly Status[]> = {
  open: ["investigating", "resolved"],
  investigating: ["open", "resolved"],
  resolved: ["open"],
};

const SORTS: Record<ListIncidentsQuery["sort"], Record<string, SortOrder>> = {
  updated: { updatedAt: -1 },
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  // Severity is a word, so its order is applied after the query (see listIncidents).
  "severity-desc": { updatedAt: -1 },
  "severity-asc": { updatedAt: -1 },
};

// The search text is typed by a user, so special regex characters must be treated as plain text.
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

// The only way to change a status. It also keeps the resolution fields and the history in step.
export const changeIncidentStatus = async (id: string, { status, resolutionNote }: ChangeStatusInput) => {
  const incident = await getIncident(id);
  if (!STATUS_TRANSITIONS[incident.status].includes(status)) {
    throw new ConflictError(`An incident cannot change from ${incident.status} to ${status}`);
  }

  const now = new Date();
  const note = resolutionNote || undefined;
  incident.statusHistory.push({ previousStatus: incident.status, newStatus: status, changedAt: now, note });
  incident.status = status;
  // Leaving "resolved" clears the resolution. Earlier history records stay as they are.
  incident.resolvedAt = status === "resolved" ? now : undefined;
  incident.resolutionNote = status === "resolved" ? note : undefined;
  return incident.save();
};

export const deleteIncident = async (id: string) => {
  const incident = await IncidentModel.findByIdAndDelete(id);
  if (!incident) throw new NotFoundError("Incident");
};

// Called when a project is deleted: its incidents have nowhere to live anymore.
export const deleteIncidentsOfProject = async (projectId: string) => {
  await IncidentModel.deleteMany({ projectId });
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
