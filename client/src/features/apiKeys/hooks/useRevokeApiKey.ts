import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as apiKeysApi from '../api/apiKeysApi';
import { getEventStatsKey } from '../../../api/eventQueryKeys';
import { getProjectApiKeysKey } from '../utils/apiKeyQueryKey';
import type { ApiKey } from '../types/apiKey.types';

const useRevokeApiKey = (projectId: ApiKey['projectId']) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (keyId: ApiKey['id']) => apiKeysApi.revokeApiKey(projectId, keyId),
    onSuccess: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: getProjectApiKeysKey(projectId) }),
      queryClient.invalidateQueries({ queryKey: getEventStatsKey(projectId) }),
    ]),
  });
};

export default useRevokeApiKey;
