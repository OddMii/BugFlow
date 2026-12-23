import { expectShape, request } from '../../../api/apiClient';
import { isApiKey, isApiKeyCreated, isApiKeyList } from '../utils/isApiKeyList';
import type { ApiKey, ApiKeyCreated } from '../types/apiKey.types';

export const listApiKeys = async (projectId: ApiKey['projectId']): Promise<ApiKey[]> =>
  expectShape(await request('/api-keys', { query: { projectId } }), isApiKeyList);

export const revokeApiKey = async (id: ApiKey['id'], projectId: ApiKey['projectId']): Promise<ApiKey> =>
  expectShape(await request(`/api-keys/${id}/revoke`, { method: 'POST', query: { projectId } }), isApiKey);

export const createApiKey = async (projectId: ApiKey['projectId'], name: string): Promise<ApiKeyCreated> =>
  expectShape(await request('/api-keys', { method: 'POST', body: { projectId, name: name.trim() } }), isApiKeyCreated);
