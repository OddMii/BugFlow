import { useCallback } from 'react';
import useRemoteData from '../../../hooks/useRemoteData';
import * as eventsApi from '../api/eventsApi';
import { getRecentEventsKey } from '../../../api/eventQueryKeys';
import { getPollOptions } from '../../../utils/getPollOptions';
import { EVENTS_POLL_MS } from '../constants/pollInterval';

const options = { staleTime: 0, ...getPollOptions(EVENTS_POLL_MS) };

const useRecentEvents = (projectId: string) => {
  const load = useCallback(() => eventsApi.listRecentEvents(projectId), [projectId]);
  return useRemoteData(getRecentEventsKey(projectId), load, options);
};

export default useRecentEvents;
