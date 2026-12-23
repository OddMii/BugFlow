import { useCallback } from 'react';
import useRemoteData from '../../../hooks/useRemoteData';
import * as apiKeysApi from '../api/apiKeysApi';
import { getProjectApiKeysKey } from '../utils/apiKeyQueryKey';

const useApiKeys = (projectId: string) => {
  const load = useCallback(() => apiKeysApi.listApiKeys(projectId), [projectId]);
  const { data, status, error, reload } = useRemoteData(getProjectApiKeysKey(projectId), load);

  return { apiKeys: data ?? [], status, error, reload };
};

export default useApiKeys;
