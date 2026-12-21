import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { getErrorText } from '../api/apiClient';

type State<T> = { status: 'loading' } | { status: 'error'; error: string } | { status: 'ready'; data: T };

// Loads data from the server on mount. `load` must be stable (wrap it in useCallback), or the data is fetched again.
const useRemoteData = <T>(load: () => Promise<T>) => {
  const [state, setState] = useState<State<T>>({ status: 'loading' });
  const latest = useRef(0);

  const reload = useCallback(() => {
    const request = ++latest.current;
    setState({ status: 'loading' });
    load().then(
      (data) => {
        // An older answer must not overwrite a newer one.
        if (request === latest.current) setState({ status: 'ready', data });
      },
      (error: unknown) => {
        if (request === latest.current) setState({ status: 'error', error: getErrorText(error) });
      },
    );
  }, [load]);

  useEffect(() => {
    reload();
    return () => {
      latest.current += 1;
    };
  }, [reload]);

  // Lets a hook put the server's answer to a change into the list without loading everything again.
  const setData: Dispatch<SetStateAction<T>> = useCallback((update) => {
    setState((current) => {
      if (current.status !== 'ready') return current;
      const data = typeof update === 'function' ? (update as (value: T) => T)(current.data) : update;
      return { status: 'ready', data };
    });
  }, []);

  return {
    status: state.status,
    data: state.status === 'ready' ? state.data : undefined,
    error: state.status === 'error' ? state.error : undefined,
    setData,
    reload,
  };
};

export default useRemoteData;
