import useLocalStorage from '../../../hooks/useLocalStorage';
import incidentsData from '../data/incidents.json';
import { isIncidentCounters } from '../utils/isIncidentCounters';
import { isIncidentList } from '../utils/isIncidentList';
import type { IncidentCounters, StoredIncident } from '../types/incident.types';

export const INCIDENTS_STORAGE_KEY = 'bugflow.incidents';

export const INCIDENT_COUNTERS_STORAGE_KEY = 'bugflow.incidentCounters';

const initialCounters: IncidentCounters = {};
const initialIncidents = incidentsData as StoredIncident[];

const useStoredIncidents = () => {
  const [allIncidents, setIncidents] = useLocalStorage<StoredIncident[]>(
    INCIDENTS_STORAGE_KEY,
    initialIncidents,
    isIncidentList,
  );

  const [counters, setCounters] = useLocalStorage<IncidentCounters>(
    INCIDENT_COUNTERS_STORAGE_KEY,
    initialCounters,
    isIncidentCounters,
  );

  return { allIncidents, setIncidents, counters, setCounters };
};

export default useStoredIncidents;
