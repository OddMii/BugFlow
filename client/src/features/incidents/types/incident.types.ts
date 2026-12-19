import type { Environment } from '../../../types/environment.types';
import type { BugCategory, BugSeverity } from './bugReport.types';

export type IncidentStatus = 'open';
export type IncidentSource = 'manual';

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

  stepsToReproduce?: string;
  expectedBehavior?: string;
  actualBehavior?: string;
  affectedUrl?: string;

  createdAt: string;
  updatedAt: string;
}

// Incidents saved before numbers were stored have none.
export type StoredIncident = Omit<Incident, 'number'> & { number?: number };

// Per project id: the highest BUG number among its deleted incidents.
export type IncidentCounters = Record<Incident['projectId'], number>;
