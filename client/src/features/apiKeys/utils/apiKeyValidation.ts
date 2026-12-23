export const API_KEY_NAME_MIN_LENGTH = 2;
export const API_KEY_NAME_MAX_LENGTH = 50;

// Same rule as the server (trimmed, 2–50 characters); here it only gives quick feedback.
export const getApiKeyNameError = (name: string): string | undefined => {
  const length = name.trim().length;
  if (length < API_KEY_NAME_MIN_LENGTH) return `Name must be at least ${API_KEY_NAME_MIN_LENGTH} characters.`;
  if (length > API_KEY_NAME_MAX_LENGTH) return `Name must be at most ${API_KEY_NAME_MAX_LENGTH} characters.`;
  return undefined;
};
