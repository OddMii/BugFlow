import { atom } from 'jotai';
import { atomWithStorage } from 'jotai/utils';
import { readStorage, writeStorage } from '../../../utils/browserStorage';
import incidentsData from '../data/incidents.json';
import { assignIncidentNumbers } from '../utils/assignIncidentNumbers';
import { changeIncidentStatus } from '../utils/changeIncidentStatus';
import { isIncidentCounters } from '../utils/isIncidentCounters';
import { isIncidentList } from '../utils/isIncidentList';
import { canChangeStatus } from '../utils/statusTransitions';
import type { Incident, IncidentCounters, IncidentStatus, StoredIncident } from '../types/incident.types';

export const INCIDENTS_STORAGE_KEY = 'bugflow.incidents';

export const INCIDENT_COUNTERS_STORAGE_KEY = 'bugflow.incidentCounters';

const validatedStorage = <T>(isValid: (value: unknown) => value is T) => ({
  getItem: (key: string, initialValue: T) => readStorage(key, initialValue, isValid),
  setItem: writeStorage,
  removeItem: (key: string) => window.localStorage.removeItem(key),
});

// getOnInit avoids a first render with the seed data before the saved data is read.
export const incidentsAtom = atomWithStorage<StoredIncident[]>(
  INCIDENTS_STORAGE_KEY,
  incidentsData as StoredIncident[],
  validatedStorage(isIncidentList),
  { getOnInit: true },
);

export const incidentCountersAtom = atomWithStorage<IncidentCounters>(
  INCIDENT_COUNTERS_STORAGE_KEY,
  {},
  validatedStorage(isIncidentCounters),
  { getOnInit: true },
);

export type StatusUpdateResult = 'updated' | 'not-found' | 'unchanged' | 'invalid-transition';

export const updateIncidentStatusAtom = atom(
  null,
  (get, set, id: Incident['id'], status: IncidentStatus, resolutionNote?: string): StatusUpdateResult => {
    const incidents = assignIncidentNumbers(get(incidentsAtom));
    const incident = incidents.find((item) => item.id === id);

    if (!incident) return 'not-found';
    if (incident.status === status) return 'unchanged';
    if (!canChangeStatus(incident.status, status)) return 'invalid-transition';

    const updated = changeIncidentStatus(incident, status, new Date(), resolutionNote);
    set(incidentsAtom, incidents.map((item) => (item === incident ? updated : item)));
    return 'updated';
  },
);
