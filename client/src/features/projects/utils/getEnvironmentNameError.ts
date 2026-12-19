// "Unknown" = no environment (null)
const RESERVED_NAMES = ['unknown', 'not specified', 'unknown / not specified'];

export const getEnvironmentNameError = (name: string, otherNames: string[]) => {
  const normalized = name.trim().toLowerCase();
  if (normalized === '') return 'Enter an environment name.';
  if (RESERVED_NAMES.includes(normalized)) return 'This name is reserved for an unknown environment.';
  if (otherNames.some((other) => other.trim().toLowerCase() === normalized)) return 'This environment already exists.';
  return undefined;
};
