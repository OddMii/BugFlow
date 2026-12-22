import { getIncidentDetailKey } from '../../../api/incidentQueryKeys';
import type { Incident } from '../types/incident.types';

// Cache key of one incident. useIncident reads it and useIncidents keeps it in step with the list.
export const getIncidentKey = (id: Incident['id']) => getIncidentDetailKey(id);
