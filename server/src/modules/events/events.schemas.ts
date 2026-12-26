import { z } from "zod";
import { EVENT_MESSAGE_MAX_LENGTH } from "./events.model";
import { redactSecrets } from "./events.sanitize";
import { EVENT_SORTS, EVENT_TYPES } from "./events.types";

export const EVENT_BODY_LIMIT = "64kb";

export const HTTP_METHODS = ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "TRACE", "CONNECT"] as const;

// Limits are checked on what was sent; secrets are then removed from the text that is saved.
const safeText = (max: number) => z.string().trim().max(max).transform(redactSecrets);
const optionalText = (max: number) => safeText(max).optional();

export const createEventBody = z.object({
  type: z.enum(EVENT_TYPES),
  message: z.string().trim().min(1).max(EVENT_MESSAGE_MAX_LENGTH).transform(redactSecrets),
  errorName: optionalText(100),
  stackTrace: optionalText(20000),
  environment: optionalText(50),
  service: optionalText(100),
  endpoint: optionalText(500),
  method: z.string().trim().toUpperCase().pipe(z.enum(HTTP_METHODS)).optional(),
  statusCode: z.number().int().min(100).max(599).optional(),
  responseTime: z.number().min(0).optional(),
  appVersion: optionalText(50),
  // Kept as the ISO text; Mongoose turns it into a Date when it saves.
  timestamp: z.iso.datetime({ offset: true }).optional(),
  // Only the API key decides these two, so sending them is a 400.
  projectId: z.undefined().optional(),
  apiKeyId: z.undefined().optional(),
});

export const DEFAULT_EVENTS_LIMIT = 5;
export const MAX_EVENTS_LIMIT = 100;

export const DEFAULT_INCIDENT_EVENTS_LIMIT = 10;
export const MAX_INCIDENT_EVENTS_LIMIT = 50;
export const MAX_EVENTS_PAGE = 100_000;

export const incidentEventsParams = z.object({
  incidentId: z.string().regex(/^[0-9a-f]{24}$/i, "Must be a valid id"),
});

export const listIncidentEventsQuery = z.object({
  page: z.coerce.number().int().min(1).max(MAX_EVENTS_PAGE).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_INCIDENT_EVENTS_LIMIT).default(DEFAULT_INCIDENT_EVENTS_LIMIT),
  sort: z.enum(EVENT_SORTS).default("newest"),
});

export const projectEventsParams = z.object({
  projectId: z.string().regex(/^[0-9a-f]{24}$/i, "Must be a valid id"),
});

// A query value is text, so it is converted; "abc", "0", "2.5" and "101" are all a 400.
export const listEventsQuery = z.object({
  limit: z.coerce.number().int().min(1).max(MAX_EVENTS_LIMIT).default(DEFAULT_EVENTS_LIMIT),
});
