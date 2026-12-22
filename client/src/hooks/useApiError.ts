import { useCallback, useRef, useState } from 'react';
import { getErrorText, isRetryableError, isStaleDataError } from '../api/apiClient';

interface AttemptOptions {
  retryable?: boolean;
}

// Runs a request and keeps its error text for an ErrorDialog. Resolves to undefined when the request failed.
const useApiError = (onStale?: () => void) => {
  const [error, setError] = useState<string>();
  const [canRetry, setCanRetry] = useState(false);
  const lastWork = useRef<() => Promise<unknown>>(undefined);
  const onStaleRef = useRef(onStale);
  onStaleRef.current = onStale;

  const attempt = useCallback(async <T>(work: () => Promise<T>, { retryable = false }: AttemptOptions = {}): Promise<T | undefined> => {
    try {
      return await work();
    } catch (caught) {
      setError(getErrorText(caught));
      lastWork.current = work;
      setCanRetry(retryable && isRetryableError(caught));
      if (isStaleDataError(caught)) onStaleRef.current?.();
      return undefined;
    }
  }, []);

  const clearError = useCallback(() => {
    setError(undefined);
    setCanRetry(false);
  }, []);

  const retry = useCallback(() => {
    const work = lastWork.current;
    clearError();
    if (work) void attempt(work, { retryable: true });
  }, [attempt, clearError]);

  return { error, attempt, clearError, retry: canRetry ? retry : undefined };
};

export default useApiError;
