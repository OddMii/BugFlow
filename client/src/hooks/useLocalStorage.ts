import { useEffect, useState } from 'react';
import { readStorage, writeStorage } from '../utils/browserStorage';

const useLocalStorage = <T>(key: string, initialValue: T, isValid: (value: unknown) => value is T) => {
  const [value, setValue] = useState<T>(() => readStorage(key, initialValue, isValid));

  useEffect(() => {
    if (value === initialValue) return;
    writeStorage(key, value);
  }, [key, value, initialValue]);

  return [value, setValue] as const;
};

export default useLocalStorage;
