import { useCallback, useState } from 'react';
import { getErrorText } from '../api/apiClient';

// Runs a request and keeps its error text for an ErrorDialog. Resolves to undefined when the request failed.
const useApiError = () => {
  const [error, setError] = useState<string>();

  const attempt = useCallback(async <T>(work: () => Promise<T>): Promise<T | undefined> => {
    try {
      return await work();
    } catch (caught) {
      setError(getErrorText(caught));
      return undefined;
    }
  }, []);

  const clearError = useCallback(() => setError(undefined), []);

  return { error, attempt, clearError };
};

export default useApiError;
