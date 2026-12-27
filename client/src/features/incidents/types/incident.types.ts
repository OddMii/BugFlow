import type { STATUS_OPTIONS } from '../constants/bugReportOptions';
import type { Environment } from '../../../types/environment.types';
import type { PaginatedResponse } from '../../../types/pagination.types';
import type { BugCategory, BugSeverity } from './bugReport.types';

export type IncidentStatus = (typeof STATUS_OPTIONS)[number];
export type IncidentSource = 'manual' | 'automatic';

export interface IncidentStatusChange {
  id: string;
  previousStatus: IncidentStatus;
  newStatus: IncidentStatus;
  changedAt: string;
  note?: string;
  triggeredBy?: 'user' | 'system';
}

// One event of an incident, with its error context.
export interface IncidentEvent {
  id: string;
  incidentId: string;
  projectId: string;
  type: string;
  message: string;
  errorName?: string;
  stackTrace?: string;
  environment?: string;
  service?: string;
  endpoint?: string;
  method?: string;
  statusCode?: number;
  responseTime?: number;
  appVersion?: string;
  timestamp: string;
  receivedAt: string;
}

export interface Incident {
  id: string;
  projectId: string;
  number: number;
  title: string;
  description: string;
  category: BugCategory;
  severity: BugSeverity;
  status: IncidentStatus;
  // null means the environment is unknown.
  environmentId: Environment['id'] | null;
  source: IncidentSource;
  // Set by the server, only on automatic incidents.
  fingerprint?: string;
  occurrenceCount?: number;
  firstSeenAt?: string;
  lastSeenAt?: string;
  latestEventId?: string;
  stepsToReproduce?: string;
  expectedBehavior?: string;
  actualBehavior?: string;
  affectedUrl?: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  resolutionNote?: string;
  statusHistory?: IncidentStatusChange[];
}

// What GET /api/incidents/:id answers.
export interface IncidentDetails extends Incident {
  latestEvent?: IncidentEvent | null;
}

// Events are always sorted by the time the server received them.
export type IncidentEventSort = 'newest' | 'oldest';

export interface IncidentEventsParams {
  page: number;
  limit: number;
  sort: IncidentEventSort;
}

// What GET /api/incidents/:incidentId/events answers.
export type IncidentEventsResponse = PaginatedResponse<IncidentEvent>;
