import type { Environment } from '../../../types/environment.types';
import type { BugCategory, BugSeverity } from '../types/bugReport.types';
import type { Incident, IncidentStatus } from '../types/incident.types';

export const ALL = 'all';
export const UNKNOWN_ENVIRONMENT = 'unknown';

export interface IncidentFilters {
  search: string;
  status: IncidentStatus | typeof ALL;
  severity: BugSeverity | typeof ALL;
  category: BugCategory | typeof ALL;
  environment: string;
}

export const DEFAULT_INCIDENT_FILTERS: IncidentFilters = { search: '', status: ALL, severity: ALL, category: ALL, environment: ALL };

export const filterIncidents = <Item extends Incident>(incidents: Item[], filters: IncidentFilters, environments: Environment[]): Item[] => {
  const query = filters.search.trim().toLowerCase();
  const knownIds = new Set(environments.map((environment) => environment.id));
  const getEnvironment = ({ environmentId }: Incident) =>
    environmentId !== null && knownIds.has(environmentId) ? environmentId : UNKNOWN_ENVIRONMENT;

  return incidents.filter(
    (incident) =>
      incident.title.toLowerCase().includes(query) &&
      (filters.status === ALL || incident.status === filters.status) &&
      (filters.severity === ALL || incident.severity === filters.severity) &&
      (filters.category === ALL || incident.category === filters.category) &&
      (filters.environment === ALL || getEnvironment(incident) === filters.environment),
  );
};
