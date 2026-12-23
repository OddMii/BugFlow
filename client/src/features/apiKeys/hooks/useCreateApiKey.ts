import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as apiKeysApi from '../api/apiKeysApi';
import { getEventStatsKey } from '../../../api/eventQueryKeys';
import { getProjectApiKeysKey } from '../utils/apiKeyQueryKey';
import type { CreateApiKeyInput } from '../utils/apiKeyValidation';
import type { ApiKey } from '../types/apiKey.types';

// Resolves to the full key, which the caller keeps only in its own state. The key is never put in the list.
const useCreateApiKey = (projectId: ApiKey['projectId']) => {
  const queryClient = useQueryClient();
  const { mutateAsync, reset } = useMutation({
    mutationFn: (input: CreateApiKeyInput) => apiKeysApi.createApiKey(projectId, input.name),
    gcTime: 0,
    onSuccess: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: getProjectApiKeysKey(projectId) }),
      queryClient.invalidateQueries({ queryKey: getEventStatsKey(projectId) }),
    ]),
  });

  return async (input: CreateApiKeyInput): Promise<string> => {
    try {
      const { key } = await mutateAsync(input);
      return key;
    } finally {
      reset();
    }
  };
};

export default useCreateApiKey;
