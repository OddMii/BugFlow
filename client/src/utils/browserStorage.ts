export const readStorage = <T>(key: string, initialValue: T, isValid: (value: unknown) => value is T): T => {
  try {
    const stored = window.localStorage.getItem(key);
    if (stored === null) return initialValue;
    const value: unknown = JSON.parse(stored);
    return isValid(value) ? value : initialValue;
  } catch {
    return initialValue;
  }
};

export const writeStorage = (key: string, value: unknown) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The app keeps working from memory when storage is full or blocked.
  }
};
