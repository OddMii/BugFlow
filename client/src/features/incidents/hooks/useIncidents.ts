import { useCallback, useMemo } from 'react';
import useRemoteData from '../../../hooks/useRemoteData';
import * as incidentsApi from '../api/incidentsApi';
import { getProjectIncidents } from '../utils/getProjectIncidents';
import type { IncidentDraft } from '../utils/createIncident';
import type { Incident, IncidentStatus } from '../types/incident.types';

// The server is the source of truth. The mutations resolve when the server accepted the change and reject with an ApiError otherwise.
const useIncidents = (projectId: string) => {
  const load = useCallback(() => incidentsApi.listIncidents(projectId), [projectId]);
  const { data, status, error, setData, reload } = useRemoteData(['incidents', projectId], load);
  const incidents = useMemo(() => getProjectIncidents(data ?? [], projectId), [data, projectId]);

  const replace = useCallback(
    (updated: Incident) => setData((current) => current.map((item) => (item.id === updated.id ? updated : item))),
    [setData],
  );

  const addIncident = useCallback(
    async (draft: IncidentDraft) => {
      const created = await incidentsApi.createIncident(projectId, draft);
      setData((current) => [...current, created]);
    },
    [projectId, setData],
  );

  const editIncident = useCallback(
    async (id: Incident['id'], draft: IncidentDraft) => replace(await incidentsApi.updateIncident(id, draft)),
    [replace],
  );

  const updateIncidentStatus = useCallback(
    async (id: Incident['id'], newStatus: IncidentStatus, resolutionNote?: string) =>
      replace(await incidentsApi.changeIncidentStatus(id, newStatus, resolutionNote)),
    [replace],
  );

  const deleteIncident = useCallback(
    async (id: Incident['id']) => {
      await incidentsApi.deleteIncident(id);
      setData((current) => current.filter((item) => item.id !== id));
    },
    [setData],
  );

  return { incidents, status, error, reload, addIncident, editIncident, updateIncidentStatus, deleteIncident };
};

export default useIncidents;
