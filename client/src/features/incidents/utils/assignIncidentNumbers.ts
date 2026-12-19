import type { Incident, IncidentCounters, StoredIncident } from '../types/incident.types';

export const getNextIncidentNumber = (
  incidents: StoredIncident[],
  projectId: string,
  counters: IncidentCounters = {},
): number =>
  incidents
    .filter((incident) => incident.projectId === projectId)
    .reduce((highest, incident) => Math.max(highest, incident.number ?? 0), counters[projectId] ?? 0) + 1;

export const assignIncidentNumbers = (incidents: StoredIncident[]): Incident[] => {
  const numbered = [...incidents];
  [...incidents]
    .sort((first, second) => Date.parse(first.createdAt) - Date.parse(second.createdAt))
    .filter((incident) => incident.number === undefined)
    .forEach((incident) => {
      numbered[incidents.indexOf(incident)] = {
        ...incident,
        number: getNextIncidentNumber(numbered, incident.projectId),
      };
    });
  return numbered.map((incident) => ({ ...incident, number: incident.number ?? 0 }));
};
