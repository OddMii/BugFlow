import { z } from "zod";
import {
  AFFECTED_URL_MAX_LENGTH,
  BEHAVIOR_MAX_LENGTH,
  DESCRIPTION_MAX_LENGTH,
  DESCRIPTION_MIN_LENGTH,
  INCIDENT_CATEGORIES,
  INCIDENT_SEVERITIES,
  INCIDENT_STATUSES,
  RESOLUTION_NOTE_MAX_LENGTH,
  STEPS_MAX_LENGTH,
  TITLE_MAX_LENGTH,
  TITLE_MIN_LENGTH,
} from "./incidents.model";

// A MongoDB id is 24 hex characters. Checking it here gives a clear 400 instead of a database error.
const objectId = z.string().regex(/^[0-9a-f]{24}$/i, "Must be a valid id");

// The environment filter also accepts this word for incidents with no environment.
export const UNKNOWN_ENVIRONMENT = "unknown";

export const incidentIdParams = z.object({ id: objectId });

const isUrl = (value: string) => {
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
};

const incidentFields = z.object({
  title: z.string().trim().min(TITLE_MIN_LENGTH).max(TITLE_MAX_LENGTH),
  description: z.string().trim().min(DESCRIPTION_MIN_LENGTH).max(DESCRIPTION_MAX_LENGTH),
  category: z.enum(INCIDENT_CATEGORIES),
  severity: z.enum(INCIDENT_SEVERITIES),
  // null means the environment is unknown.
  environmentId: objectId.nullable(),
  // An empty text means "not filled in".
  stepsToReproduce: z.string().trim().max(STEPS_MAX_LENGTH),
  expectedBehavior: z.string().trim().max(BEHAVIOR_MAX_LENGTH),
  actualBehavior: z.string().trim().max(BEHAVIOR_MAX_LENGTH),
  affectedUrl: z
    .string()
    .trim()
    .max(AFFECTED_URL_MAX_LENGTH)
    .refine((url) => url === "" || isUrl(url), "Must be a valid URL"),
});

// Only these are required. The status, number, source and dates are set by the server, so keys for them are dropped.
export const createIncidentBody = incidentFields
  .partial()
  .required({ title: true, description: true, category: true, severity: true })
  .extend({ projectId: objectId });

// An edit changes only the fields that are sent. The project of an incident never changes.
export const updateIncidentBody = incidentFields
  .partial()
  .refine((body) => Object.keys(body).length > 0, "Send at least one field to change");

export const changeStatusBody = z
  .object({
    status: z.enum(INCIDENT_STATUSES),
    resolutionNote: z.string().trim().max(RESOLUTION_NOTE_MAX_LENGTH).optional(),
  })
  .refine((body) => body.resolutionNote === undefined || body.status === "resolved", {
    path: ["resolutionNote"],
    message: "Only allowed when the status is resolved",
  });

export const SORT_KEYS = ["updated", "newest", "oldest", "severity-desc", "severity-asc"] as const;

export const listIncidentsQuery = z.object({
  projectId: objectId,
  search: z.string().trim().max(TITLE_MAX_LENGTH).optional(),
  status: z.enum(INCIDENT_STATUSES).optional(),
  severity: z.enum(INCIDENT_SEVERITIES).optional(),
  category: z.enum(INCIDENT_CATEGORIES).optional(),
  environment: z.union([objectId, z.literal(UNKNOWN_ENVIRONMENT)]).optional(),
  sort: z.enum(SORT_KEYS).default("updated"),
});

export type CreateIncidentInput = z.infer<typeof createIncidentBody>;
export type UpdateIncidentInput = z.infer<typeof updateIncidentBody>;
export type ChangeStatusInput = z.infer<typeof changeStatusBody>;
export type ListIncidentsQuery = z.infer<typeof listIncidentsQuery>;
