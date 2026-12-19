import useLocalStorage from '../../../hooks/useLocalStorage';
import incidentsData from '../data/incidents.json';
import { createIncident, type IncidentDraft } from '../utils/createIncident';
import { getProjectIncidents } from '../utils/getProjectIncidents';
import { assignIncidentNumbers, getNextIncidentNumber } from '../utils/assignIncidentNumbers';
import { isIncidentCounters } from '../utils/isIncidentCounters';
import { isIncidentList } from '../utils/isIncidentList';
import { updateIncident } from '../utils/updateIncident';
import type { Incident, IncidentCounters, StoredIncident } from '../types/incident.types';

export const INCIDENTS_STORAGE_KEY = 'bugflow.incidents';

export const INCIDENT_COUNTERS_STORAGE_KEY = 'bugflow.incidentCounters';

const initialCounters: IncidentCounters = {};
const initialIncidents = incidentsData as StoredIncident[];

const useIncidents = (projectId: string) => {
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
  const allNumbered = assignIncidentNumbers(allIncidents);

  const change = (update: (current: Incident[]) => Incident[]) => {
    setIncidents((current) => update(assignIncidentNumbers(current)));
  };

  const addIncident = (draft: IncidentDraft) => {
    change((current) => [...current, createIncident(draft, projectId, getNextIncidentNumber(current, projectId, counters))]);
  };

  const editIncident = (id: Incident['id'], draft: IncidentDraft) => {
    change((current) => current.map((item) => (item.id === id ? updateIncident(item, draft) : item)));
  };

  const deleteIncident = (id: Incident['id']) => {
    const deleted = allNumbered.find((item) => item.id === id);
    if (!deleted) return;
    setCounters((current) => ({
      ...current,
      [deleted.projectId]: Math.max(current[deleted.projectId] ?? 0, deleted.number),
    }));
    change((current) => current.filter((item) => item.id !== id));
  };

  return { incidents: getProjectIncidents(allNumbered, projectId), addIncident, editIncident, deleteIncident };
};

export default useIncidents;
