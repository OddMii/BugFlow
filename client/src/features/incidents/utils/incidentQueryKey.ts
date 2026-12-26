import { getIncidentDetailKey } from '../../../api/incidentQueryKeys';
import type { Incident, IncidentEventsParams } from '../types/incident.types';

// Cache key of one incident. useIncident reads it and useIncidents keeps it in step with the list.
export const getIncidentKey = (id: Incident['id']) => getIncidentDetailKey(id);

// Starts with the incident's key, so removing a deleted incident from the cache removes its events too.
export const getIncidentEventsKey = (id: Incident['id'], params: IncidentEventsParams) => [...getIncidentKey(id), 'events', params] as const;
