import { useCallback, useRef, useState } from 'react';

// Runs one request at a time. A second call while the first is running does nothing and resolves to undefined.
const useSubmitGuard = () => {
  const isBusy = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const run = useCallback(async <T>(work: () => Promise<T>): Promise<T | undefined> => {
    if (isBusy.current) return undefined;
    isBusy.current = true;
    setIsSubmitting(true);
    try {
      return await work();
    } finally {
      isBusy.current = false;
      setIsSubmitting(false);
    }
  }, []);

  return { isSubmitting, run };
};

export default useSubmitGuard;
