import type { PaginatedResponse } from "../../shared/http/pagination";

export const EVENT_TYPES = ["error"] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const EVENT_SORTS = ["newest", "oldest"] as const;
export type EventSort = (typeof EVENT_SORTS)[number];

export interface Event {
  id: string;
  projectId: string;
  apiKeyId: string;
  type: EventType;
  message: string;
  errorName?: string;
  stackTrace?: string;
  environmentId: string | null; // null when no BugFlow environment matches
  environment?: string;
  service?: string;
  endpoint?: string;
  method?: string;
  statusCode?: number;
  responseTime?: number; // milliseconds
  appVersion?: string;
  fingerprint?: string;
  incidentId?: string;
  timestamp: string; // ISO date of when it happened
  receivedAt: string; // ISO date
}

// An event as GET /api/projects/:projectId/events sends it. Both incident fields are missing when it has no incident.
export type RecentEvent = Event & { incidentNumber?: number };

// An event as GET /api/incidents/:incidentId/events sends it.
export type IncidentEventItem = Omit<Event, "apiKeyId" | "environmentId" | "fingerprint">;

export type IncidentEventsResponse = PaginatedResponse<IncidentEventItem>;

// What the API answers after saving an event.
export interface EventAck {
  id: string;
  status: "received";
  receivedAt: string;
  incidentId: string | null; // null when adding the event to an incident failed
}

export type EventInput = Pick<Event, "type" | "message"> &
  Partial<
    Pick<
      Event,
      | "errorName"
      | "stackTrace"
      | "environment"
      | "service"
      | "endpoint"
      | "method"
      | "statusCode"
      | "responseTime"
      | "appVersion"
      | "timestamp"
    >
  >;

export type ConnectionStatus = "offline" | "awaiting_first_event" | "connected";

// What GET /api/projects/:projectId/events/stats answers.
export interface EventStats {
  totalEvents: number;
  lastEventReceivedAt: string | null;
  activeApiKeys: number;
  connectionStatus: ConnectionStatus;
}
