import type { Environment } from '../../../types/environment.types';
import type { BugCategory, BugSeverity } from './bugReport.types';

export type IncidentStatus = 'open';
export type IncidentSource = 'manual';

export interface Incident {
  id: string;
  projectId: string;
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
