import { useCallback, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import useRemoteData from '../../../hooks/useRemoteData';
import * as incidentsApi from '../api/incidentsApi';
import { getProjectIncidents } from '../utils/getProjectIncidents';
import { getIncidentKey } from '../utils/incidentQueryKey';
import { getProjectIncidentsKey } from '../../../api/incidentQueryKeys';
import { getPollOptions } from '../../../utils/getPollOptions';
import { INCIDENT_LIST_POLL_MS } from '../constants/pollIntervals';
import type { IncidentDraft } from '../utils/createIncident';
import type { Incident, IncidentDetails, IncidentStatus } from '../types/incident.types';

const pollOptions = getPollOptions(INCIDENT_LIST_POLL_MS);

interface Options {
  poll?: boolean;
}

const useIncidents = (projectId: string, { poll = false }: Options = {}) => {
  const queryClient = useQueryClient();
  const load = useCallback(() => incidentsApi.listIncidents(projectId), [projectId]);
  const { data, status, error, isRefreshFailed, setData, reload } = useRemoteData(getProjectIncidentsKey(projectId), load, poll ? pollOptions : undefined);
  const incidents = useMemo(() => getProjectIncidents(data ?? [], projectId), [data, projectId]);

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

  return { incidents, status, error, isRefreshFailed, reload, addIncident, editIncident, updateIncidentStatus, deleteIncident };
};

export default useIncidents;
