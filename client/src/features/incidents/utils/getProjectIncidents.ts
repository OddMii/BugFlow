import type { Incident } from '../types/incident.types';

export type NumberedIncident = Incident & { code: string };

export const getProjectIncidents = (incidents: Incident[], projectId: string): NumberedIncident[] =>
  incidents
    .filter((incident) => incident.projectId === projectId)
    .sort((first, second) => Date.parse(second.createdAt) - Date.parse(first.createdAt))
    .map((incident) => ({ ...incident, code: `BUG-${String(incident.number).padStart(3, '0')}` }));
