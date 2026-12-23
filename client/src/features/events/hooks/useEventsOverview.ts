import { useCallback } from 'react';
import useRemoteData from '../../../hooks/useRemoteData';
import * as eventsApi from '../api/eventsApi';
import { getEventStatsKey, getRecentEventsKey } from '../../../api/eventQueryKeys';
import { EVENTS_POLL_MS } from '../constants/pollInterval';

const options = { staleTime: 0, refetchInterval: EVENTS_POLL_MS };

// Loads the recent events and the connection status of a project together.
const useEventsOverview = (projectId: string) => {
  const loadEvents = useCallback(() => eventsApi.listRecentEvents(projectId), [projectId]);
  const loadStats = useCallback(() => eventsApi.getEventStats(projectId), [projectId]);
  const events = useRemoteData(getRecentEventsKey(projectId), loadEvents, options);
  const stats = useRemoteData(getEventStatsKey(projectId), loadStats, options);

  const status = events.status === 'ready' && stats.status === 'ready' ? 'ready' : events.status === 'error' || stats.status === 'error' ? 'error' : 'loading';
  const reload = () => {
    events.reload();
    stats.reload();
  };

  return { events: events.data ?? [], stats: stats.data, status, error: events.error ?? stats.error, reload } as const;
};

export default useEventsOverview;
