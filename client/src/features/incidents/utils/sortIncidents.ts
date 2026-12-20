import { SEVERITY_OPTIONS } from '../constants/bugReportOptions';
import type { IncidentSortKey } from '../constants/incidentSortOptions';
import type { Incident } from '../types/incident.types';

const byDate = (field: 'createdAt' | 'updatedAt') => (a: Incident, b: Incident) =>
  Date.parse(a[field]) - Date.parse(b[field]);

const bySeverity = (a: Incident, b: Incident) => SEVERITY_OPTIONS.indexOf(a.severity) - SEVERITY_OPTIONS.indexOf(b.severity);

const sortIncidents = <Item extends Incident>(incidents: Item[], sort: IncidentSortKey): Item[] => {
  const copy = [...incidents];
  switch (sort) {
    case 'updated':
      return copy.sort((a, b) => byDate('updatedAt')(b, a));
    case 'newest':
      return copy.sort((a, b) => byDate('createdAt')(b, a));
    case 'oldest':
      return copy.sort(byDate('createdAt'));
    case 'severity-desc':
      return copy.sort((a, b) => bySeverity(b, a) || byDate('updatedAt')(b, a));
    case 'severity-asc':
      return copy.sort((a, b) => bySeverity(a, b) || byDate('updatedAt')(b, a));
  }
};

export default sortIncidents;
