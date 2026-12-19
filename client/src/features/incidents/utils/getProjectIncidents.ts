import type { Incident } from '../types/incident.types';

export type NumberedIncident = Incident & { code: string };

export const getProjectIncidents = (incidents: Incident[], projectId: string): NumberedIncident[] =>
  incidents
    .filter((incident) => incident.projectId === projectId)
    .sort((first, second) => Date.parse(first.createdAt) - Date.parse(second.createdAt))
    .map((incident, index) => ({ ...incident, code: `BUG-${String(index + 1).padStart(3, '0')}` }))
    .reverse();
