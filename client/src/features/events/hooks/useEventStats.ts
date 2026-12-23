import { useCallback } from 'react';
import useRemoteData from '../../../hooks/useRemoteData';
import * as eventsApi from '../api/eventsApi';
import { getEventStatsKey } from '../../../api/eventQueryKeys';
import { EVENTS_POLL_MS } from '../constants/pollInterval';

// Same key and options as useEventsOverview, so both share one request.
const options = { staleTime: 0, refetchInterval: EVENTS_POLL_MS };

const useEventStats = (projectId: string) => {
  const load = useCallback(() => eventsApi.getEventStats(projectId), [projectId]);
  return useRemoteData(getEventStatsKey(projectId), load, options);
};

export default useEventStats;
