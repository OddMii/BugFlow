import { useCallback, useRef, type Dispatch, type SetStateAction } from 'react';
import { useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { ApiError, getErrorText } from '../api/apiClient';

// Loads data from the server with React Query. Data with the same `queryKey` is shared and cached by every component that asks for it.
interface Options {
  staleTime?: number;
  refetchInterval?: number | ((query: { state: { data: unknown } }) => number | false);
  refetchIntervalInBackground?: boolean;
}

const useRemoteData = <T>(queryKey: QueryKey, load: () => Promise<T>, options: Options = {}) => {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey, queryFn: load, ...options });

  // The key may be a new array on every render; setData must stay the same function.
  const keyRef = useRef(queryKey);
  keyRef.current = queryKey;

  const setData: Dispatch<SetStateAction<T>> = useCallback(
    (update) => {
      queryClient.setQueryData<T>(keyRef.current, (current) => {
        if (current === undefined) return current;
        return typeof update === 'function' ? (update as (value: T) => T)(current) : update;
      });
    },
    [queryClient],
  );

  const reload = useCallback(() => {
    void query.refetch();
  }, [query]);

  // A failed refetch keeps the old data on screen; only a load with nothing to show is an error.
  const status = query.data !== undefined ? 'ready' : query.isError && !query.isFetching ? 'error' : 'loading';

  // The server answers 404 for an id that does not exist and 400 for one that is not even well formed; for a page both mean "not found".
  const isNotFound = status === 'error' && query.error instanceof ApiError && (query.error.status === 404 || query.error.status === 400);

  return {
    status,
    isNotFound,
    isRefreshFailed: query.isRefetchError,
    data: query.data,
    error: status === 'error' ? getErrorText(query.error) : undefined,
    setData,
    reload,
  } as const;
};

export default useRemoteData;
