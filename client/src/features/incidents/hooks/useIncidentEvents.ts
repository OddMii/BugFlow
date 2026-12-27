import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { listIncidentEvents } from '../api/incidentsApi';
import { getIncidentEventsKey } from '../utils/incidentQueryKey';
import { getPollOptions } from '../../../utils/getPollOptions';
import { INCIDENT_EVENTS_POLL_MS } from '../constants/pollIntervals';
import type { Incident, IncidentEventsParams } from '../types/incident.types';

const pollOptions = getPollOptions(INCIDENT_EVENTS_POLL_MS);

// Loads one page of an incident's events. The page on screen stays until the next one arrives.
const useIncidentEvents = (incidentId: Incident['id'], params: IncidentEventsParams, enabled = true) =>
  useQuery({
    queryKey: getIncidentEventsKey(incidentId, params),
    queryFn: () => listIncidentEvents(incidentId, params),
    enabled: Boolean(incidentId) && enabled,
    placeholderData: keepPreviousData,
    ...(params.page === 1 && params.sort === 'newest' ? pollOptions : {}),
  });

export default useIncidentEvents;
