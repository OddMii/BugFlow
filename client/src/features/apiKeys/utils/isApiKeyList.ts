import type { ApiKey, ApiKeyCreated } from '../types/apiKey.types';

const isOptionalText = (value: unknown) => value === undefined || typeof value === 'string';

export const isApiKey = (value: unknown): value is ApiKey => {
  if (typeof value !== 'object' || value === null) return false;
  const key = value as Record<string, unknown>;
  return (
    ['id', 'projectId', 'name', 'keyPrefix', 'createdAt'].every((field) => typeof key[field] === 'string') &&
    isOptionalText(key.lastUsedAt) &&
    isOptionalText(key.revokedAt)
  );
};

export const isApiKeyList = (value: unknown): value is ApiKey[] => Array.isArray(value) && value.every(isApiKey);

export const isApiKeyCreated = (value: unknown): value is ApiKeyCreated =>
  isApiKey(value) && typeof (value as unknown as Record<string, unknown>).key === 'string';
