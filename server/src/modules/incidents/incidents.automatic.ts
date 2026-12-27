import { DESCRIPTION_MAX_LENGTH, TITLE_MAX_LENGTH, TITLE_MIN_LENGTH } from "./incidents.model";
import type { INCIDENT_SEVERITIES } from "./incidents.model";

export interface IncidentEvent {
  id: string;
  projectId: string;
  environmentId: string | null;
  fingerprint: string;
  message: string; // already sanitized
  normalizedMessage: string;
  statusCode?: number;
  receivedAt: Date;
}

export const getAutomaticSeverity = (statusCode?: number): (typeof INCIDENT_SEVERITIES)[number] =>
  statusCode !== undefined && statusCode >= 500 && statusCode <= 599 ? "High" : "Medium";

const fitText = (text: string, max: number) => {
  const full = text.trim().length < TITLE_MIN_LENGTH ? `Error: ${text.trim()}` : text.trim();
  if (full.length <= max) return full;
  return `${full.slice(0, max - 1).replace(/[\uD800-\uDBFF]$/, "").trimEnd()}…`;
};

export const toAutomaticIncident = (event: IncidentEvent) => ({
  projectId: event.projectId,
  title: fitText(event.normalizedMessage, TITLE_MAX_LENGTH),
  description: fitText(event.message, DESCRIPTION_MAX_LENGTH),
  category: "Backend" as const,
  severity: getAutomaticSeverity(event.statusCode),
  status: "open" as const,
  source: "automatic" as const,
  environmentId: event.environmentId,
  fingerprint: event.fingerprint,
  occurrenceCount: 1,
  firstSeenAt: event.receivedAt,
  lastSeenAt: event.receivedAt,
  latestEventId: event.id,
  statusHistory: [],
});
