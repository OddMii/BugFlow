import { formatIncidentCode } from '../../../utils/formatIncidentCode';
import type { Incident } from '../types/incident.types';

export type NumberedIncident = Incident & { code: string };

export const addIncidentCode = <T extends Incident>(incident: T): T & NumberedIncident => ({
  ...incident,
  code: formatIncidentCode(incident.number),
});

export const getProjectIncidents = (incidents: Incident[], projectId: string): NumberedIncident[] =>
  incidents
    .filter((incident) => incident.projectId === projectId)
    .sort((first, second) => Date.parse(second.createdAt) - Date.parse(first.createdAt))
    .map(addIncidentCode);
