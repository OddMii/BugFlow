import useStoredIncidents from './useStoredIncidents';
import { createIncident, type IncidentDraft } from '../utils/createIncident';
import { getProjectIncidents } from '../utils/getProjectIncidents';
import { assignIncidentNumbers, getNextIncidentNumber } from '../utils/assignIncidentNumbers';
import { updateIncident } from '../utils/updateIncident';
import { changeIncidentStatus } from '../utils/changeIncidentStatus';
import type { Incident, IncidentStatus } from '../types/incident.types';

const useIncidents = (projectId: string) => {
  const { allIncidents, setIncidents, counters, setCounters } = useStoredIncidents();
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

  const changeStatus = (id: Incident['id'], status: IncidentStatus) => {
    change((current) => current.map((item) => (item.id === id ? changeIncidentStatus(item, status) : item)));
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

  return { incidents: getProjectIncidents(allNumbered, projectId), addIncident, editIncident, changeStatus, deleteIncident };
};

export default useIncidents;
