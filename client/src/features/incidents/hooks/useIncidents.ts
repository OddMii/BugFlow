import useLocalStorage from '../../../hooks/useLocalStorage';
import incidentsData from '../data/incidents.json';
import { createIncident, type IncidentDraft } from '../utils/createIncident';
import { getProjectIncidents } from '../utils/getProjectIncidents';
import { isIncidentList } from '../utils/isIncidentList';
import type { Incident } from '../types/incident.types';

export const INCIDENTS_STORAGE_KEY = 'bugflow.incidents';

const initialIncidents = incidentsData as Incident[];

const useIncidents = (projectId: string) => {
  const [allIncidents, setIncidents] = useLocalStorage<Incident[]>(
    INCIDENTS_STORAGE_KEY,
    initialIncidents,
    isIncidentList,
  );

  const addIncident = (draft: IncidentDraft) => {
    const incident = createIncident(draft, projectId);
    setIncidents((current) => [...current, incident]);
  };

  return { incidents: getProjectIncidents(allIncidents, projectId), addIncident };
};

export default useIncidents;
