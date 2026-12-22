import useRemoteData from '../../../hooks/useRemoteData';
import * as incidentsApi from '../api/incidentsApi';
import { getIncidentKey } from '../utils/incidentQueryKey';
import type { Incident } from '../types/incident.types';

// Loads one incident from the server. An unknown id ends as an error; isNotFound tells it apart from a failed load.
const useIncident = (id: Incident['id']) => {
  const { data, status, error, isNotFound, reload } = useRemoteData(getIncidentKey(id), () => incidentsApi.getIncident(id));
  return { incident: data, status, error, isNotFound, reload };
};

export default useIncident;
