import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as apiKeysApi from '../api/apiKeysApi';
import { getProjectApiKeysKey } from '../utils/apiKeyQueryKey';
import type { ApiKey } from '../types/apiKey.types';

const useRevokeApiKey = (projectId: ApiKey['projectId']) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (keyId: ApiKey['id']) => apiKeysApi.revokeApiKey(projectId, keyId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: getProjectApiKeysKey(projectId) }),
  });
};

export default useRevokeApiKey;
