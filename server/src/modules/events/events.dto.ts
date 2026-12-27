import type { Event, IncidentEventItem } from "./events.types";

// The stored event as the database returns it (lean), with ObjectIds and Dates.
type Text = string | null | undefined;
type Num = number | null | undefined;
interface StoredEvent {
  _id: unknown;
  projectId: unknown;
  apiKeyId: unknown;
  type: Event["type"];
  message: string;
  errorName?: Text;
  stackTrace?: Text;
  environmentId?: unknown;
  environment?: Text;
  service?: Text;
  endpoint?: Text;
  method?: Text;
  statusCode?: Num;
  responseTime?: Num;
  appVersion?: Text;
  incidentId?: unknown;
  timestamp: Date;
  receivedAt: Date;
}

// Copies the fields one by one, so nothing unexpected from the database reaches the answer.
export const toEventResponse = (stored: StoredEvent): Event => ({
  id: String(stored._id),
  projectId: String(stored.projectId),
  apiKeyId: String(stored.apiKeyId),
  type: stored.type,
  message: stored.message,
  ...(stored.errorName != null && { errorName: stored.errorName }),
  ...(stored.stackTrace != null && { stackTrace: stored.stackTrace }),
  environmentId: stored.environmentId ? String(stored.environmentId) : null,
  ...(stored.environment != null && { environment: stored.environment }),
  ...(stored.service != null && { service: stored.service }),
  ...(stored.endpoint != null && { endpoint: stored.endpoint }),
  ...(stored.method != null && { method: stored.method }),
  ...(stored.statusCode != null && { statusCode: stored.statusCode }),
  ...(stored.responseTime != null && { responseTime: stored.responseTime }),
  ...(stored.appVersion != null && { appVersion: stored.appVersion }),
  ...(stored.incidentId != null && { incidentId: String(stored.incidentId) }),
  timestamp: stored.timestamp.toISOString(),
  receivedAt: stored.receivedAt.toISOString(),
});

export const toIncidentEventResponse = (stored: StoredEvent): IncidentEventItem => {
  const { apiKeyId: _apiKeyId, environmentId: _environmentId, ...event } = toEventResponse(stored);
  return { ...event, incidentId: String(stored.incidentId) };
};
