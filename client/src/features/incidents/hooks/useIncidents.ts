import { useCallback, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import useRemoteData from '../../../hooks/useRemoteData';
import * as incidentsApi from '../api/incidentsApi';
import { getProjectIncidents } from '../utils/getProjectIncidents';
import { getIncidentKey } from '../utils/incidentQueryKey';
import { getProjectIncidentsKey } from '../../../api/incidentQueryKeys';
import type { IncidentDraft } from '../utils/createIncident';
import type { Incident, IncidentDetails, IncidentStatus } from '../types/incident.types';

// The server is the source of truth. The mutations resolve when the server accepted the change and reject with an ApiError otherwise.
const useIncidents = (projectId: string) => {
  const queryClient = useQueryClient();
  const load = useCallback(() => incidentsApi.listIncidents(projectId), [projectId]);
  const { data, status, error, setData, reload } = useRemoteData(getProjectIncidentsKey(projectId), load);
  const incidents = useMemo(() => getProjectIncidents(data ?? [], projectId), [data, projectId]);

  // The answer to a change goes into the cache at once; loading the list again too means an older request cannot leave old data in it.
  const refreshList = useCallback(
    () => void queryClient.invalidateQueries({ queryKey: getProjectIncidentsKey(projectId), exact: true }),
    [queryClient, projectId],
  );

  // useIncident keeps its own copy of one incident; it must follow the list or the details page would show old data.
  const replace = useCallback(
    (updated: Incident) => {
      setData((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      // Only the details answer has latestEvent, so keep the one on screen and load the details again.
      const key = getIncidentKey(updated.id);
      queryClient.setQueryData<IncidentDetails>(
        key,
        (current: IncidentDetails | undefined) => current && { ...updated, latestEvent: current.latestEvent },
      );
      void queryClient.invalidateQueries({ queryKey: key, exact: true });
      refreshList();
    },
    [setData, queryClient, refreshList],
  );

  const addIncident = useCallback(
    async (draft: IncidentDraft) => {
      const created = await incidentsApi.createIncident(projectId, draft);
      setData((current) => [...current, created]);
      queryClient.setQueryData<IncidentDetails>(getIncidentKey(created.id), { ...created, latestEvent: null });
      refreshList();
    },
    [projectId, setData, queryClient, refreshList],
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
      queryClient.removeQueries({ queryKey: getIncidentKey(id) });
      refreshList();
    },
    [setData, queryClient, refreshList],
  );

  return { incidents, status, error, reload, addIncident, editIncident, updateIncidentStatus, deleteIncident };
};

export default useIncidents;
