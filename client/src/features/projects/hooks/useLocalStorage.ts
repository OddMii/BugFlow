import { useEffect, useState } from 'react';

const read = <T>(key: string, initialValue: T, isValid: (value: unknown) => value is T): T => {
  try {
    const stored = window.localStorage.getItem(key);
    if (stored === null) return initialValue;
    const value: unknown = JSON.parse(stored);
    return isValid(value) ? value : initialValue;
  } catch {
    return initialValue;
  }
};

const useLocalStorage = <T>(key: string, initialValue: T, isValid: (value: unknown) => value is T) => {
  const [value, setValue] = useState<T>(() => read(key, initialValue, isValid));

  useEffect(() => {
    if (value === initialValue) return;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
    }
  }, [key, value, initialValue]);

  return [value, setValue] as const;
};

export default useLocalStorage;
