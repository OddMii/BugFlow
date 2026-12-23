import { useCallback } from 'react';
import useRemoteData from '../../../hooks/useRemoteData';
import * as apiKeysApi from '../api/apiKeysApi';
import { getProjectApiKeysKey } from '../utils/apiKeyQueryKey';
import type { ApiKey } from '../types/apiKey.types';

const useApiKeys = (projectId: string) => {
  const load = useCallback(() => apiKeysApi.listApiKeys(projectId), [projectId]);
  const { data, status, error, setData, reload } = useRemoteData(getProjectApiKeysKey(projectId), load);

  const revokeKey = useCallback(
    async (id: ApiKey['id']) => {
      const revoked = await apiKeysApi.revokeApiKey(id, projectId);
      setData((current) => current.map((item) => (item.id === id ? revoked : item)));
    },
    [projectId, setData],
  );

  const createKey = useCallback(
    async (name: string) => {
      const { key, ...created } = await apiKeysApi.createApiKey(projectId, name);
      setData((current) => [created, ...current]);
      return key;
    },
    [projectId, setData],
  );

  return { apiKeys: data ?? [], status, error, reload, revokeKey, createKey };
};

export default useApiKeys;
