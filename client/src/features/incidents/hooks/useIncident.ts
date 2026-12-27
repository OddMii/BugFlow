import useRemoteData from '../../../hooks/useRemoteData';
import * as incidentsApi from '../api/incidentsApi';
import { getIncidentKey } from '../utils/incidentQueryKey';
import { getPollOptions } from '../../../utils/getPollOptions';
import { INCIDENT_POLL_MS } from '../constants/pollIntervals';
import type { Incident } from '../types/incident.types';

const pollOptions = getPollOptions(INCIDENT_POLL_MS);

const useIncident = (id: Incident['id']) => {
  const { data, status, error, isNotFound, isRefreshFailed, reload } = useRemoteData(getIncidentKey(id), () => incidentsApi.getIncident(id), pollOptions);
  return { incident: data, status, error, isNotFound, isRefreshFailed, reload };
};

export default useIncident;
