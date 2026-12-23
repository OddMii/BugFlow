import type { ApiKey } from '../types/apiKey.types';

export const isApiKeyActive = (apiKey: Pick<ApiKey, 'revokedAt'>): boolean => !apiKey.revokedAt;

export default isApiKeyActive;
