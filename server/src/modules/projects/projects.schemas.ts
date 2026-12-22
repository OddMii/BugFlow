import { z } from "zod";
import {
  DESCRIPTION_MAX_LENGTH,
  DESCRIPTION_MIN_LENGTH,
  ENVIRONMENT_NAME_MAX_LENGTH,
  MAX_ENVIRONMENTS,
  MAX_TECHNOLOGIES,
  NAME_MAX_LENGTH,
  NAME_MIN_LENGTH,
  PROJECT_ICONS,
  TECHNOLOGY_MAX_LENGTH,
  WEBSITE_URL_MAX_LENGTH,
  isHttpUrl,
} from "./projects.model";

// A MongoDB id is 24 hex characters. Checking it here gives a clear 400 instead of a database error.
const objectId = z.string().regex(/^[0-9a-f]{24}$/i, "Must be a valid id");

export const projectIdParams = z.object({ id: objectId });

const environmentInput = z.object({
  // Send the id of an existing environment to keep it. Leave it out to add a new one.
  id: objectId.optional(),
  name: z.string().trim().min(1).max(ENVIRONMENT_NAME_MAX_LENGTH),
});

export const environmentParams = z.object({ id: objectId, environmentId: objectId });

// The same name rules as inside a project, for the routes that change one environment.
export const environmentBody = z.object({ name: z.string().trim().min(1).max(ENVIRONMENT_NAME_MAX_LENGTH) });

const projectFields = z.object({
  name: z.string().trim().min(NAME_MIN_LENGTH).max(NAME_MAX_LENGTH),
  description: z.string().trim().min(DESCRIPTION_MIN_LENGTH).max(DESCRIPTION_MAX_LENGTH),
  technologies: z.array(z.string().trim().min(1).max(TECHNOLOGY_MAX_LENGTH)).max(MAX_TECHNOLOGIES),
  // An empty text means "no website".
  websiteUrl: z
    .string()
    .trim()
    .max(WEBSITE_URL_MAX_LENGTH)
    .refine((url) => url === "" || isHttpUrl(url), "Must be an http or https URL"),
  icon: z.enum(PROJECT_ICONS),
  environments: z.array(environmentInput).max(MAX_ENVIRONMENTS),
});

// Only name and description are required. Keys we don't list (like incidentCounter) are dropped.
export const createProjectBody = projectFields.partial().required({ name: true, description: true });

// The update changes only the fields that are sent.
export const updateProjectBody = projectFields
  .partial()
  .refine((body) => Object.keys(body).length > 0, "Send at least one field to change");

export const SORT_KEYS = ["updated", "newest", "oldest", "name-asc", "name-desc"] as const;

export const listProjectsQuery = z.object({
  search: z.string().trim().max(NAME_MAX_LENGTH).optional(),
  sort: z.enum(SORT_KEYS).default("updated"),
});

export type CreateProjectInput = z.infer<typeof createProjectBody>;
export type UpdateProjectInput = z.infer<typeof updateProjectBody>;
export type EnvironmentBody = z.infer<typeof environmentBody>;
export type ListProjectsQuery = z.infer<typeof listProjectsQuery>;
