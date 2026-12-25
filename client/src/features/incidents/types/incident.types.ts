import type { STATUS_OPTIONS } from '../constants/bugReportOptions';
import type { Environment } from '../../../types/environment.types';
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

