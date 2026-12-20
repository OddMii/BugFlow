import type { Incident, IncidentStatus } from '../types/incident.types';

const countIncidentsByStatus = (incidents: Incident[]): Record<IncidentStatus, number> => {
  const counts: Record<IncidentStatus, number> = { open: 0, investigating: 0, resolved: 0 };
  incidents.forEach((incident) => {
    counts[incident.status] += 1;
  });
  return counts;
};

export default countIncidentsByStatus;
