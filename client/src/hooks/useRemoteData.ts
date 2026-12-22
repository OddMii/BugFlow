import { useCallback, useRef, type Dispatch, type SetStateAction } from 'react';
import { useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { getErrorText } from '../api/apiClient';

// Loads data from the server with React Query. Data with the same `queryKey` is shared and cached by every component that asks for it.
const useRemoteData = <T>(queryKey: QueryKey, load: () => Promise<T>) => {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey, queryFn: load });

  // The key may be a new array on every render; setData must stay the same function.
  const keyRef = useRef(queryKey);
  keyRef.current = queryKey;

  // Lets a hook put the server's answer to a change into the list without loading everything again.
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

  return {
    status,
    data: query.data,
    error: status === 'error' ? getErrorText(query.error) : undefined,
    setData,
    reload,
  } as const;
};

export default useRemoteData;
