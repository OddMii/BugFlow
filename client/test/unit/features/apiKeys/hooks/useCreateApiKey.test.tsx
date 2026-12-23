import type { ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import useCreateApiKey from '../../../../../src/features/apiKeys/hooks/useCreateApiKey';
import { getProjectApiKeysKey } from '../../../../../src/features/apiKeys/utils/apiKeyQueryKey';
import { installFakeApi } from '../../../../fakeApi';
import { createTestQueryClient } from '../../../../queryWrapper';

const setup = () => {
  const client = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, ...renderHook(() => useCreateApiKey('project-001'), { wrapper }) };
};

test('returns the full key and marks the key list stale', async () => {
  installFakeApi();
  const { client, result } = setup();
  client.setQueryData(getProjectApiKeysKey('project-001'), []);

  let key = '';
  await act(async () => {
    key = await result.current({ name: 'CI' });
  });

  expect(key).toMatch(/^bf_/);
  expect(client.getQueryState(getProjectApiKeysKey('project-001'))?.isInvalidated).toBe(true);
});

test('the full key stays out of the query cache and the mutation cache', async () => {
  installFakeApi();
  const { client, result } = setup();
  let key = '';
  await act(async () => {
    key = await result.current({ name: 'CI' });
  });

  await waitFor(() => expect(client.getMutationCache().getAll()).toHaveLength(0));
  expect(JSON.stringify(client.getQueryCache().getAll().map((query) => query.state.data))).not.toContain(key);
});

test('a failed create rejects and leaves nothing in the mutation cache', async () => {
  const api = installFakeApi();
  const { client, result } = setup();
  api.failNextChange(500, 'Something went wrong.');

  await act(async () => {
    await expect(result.current({ name: 'CI' })).rejects.toThrow();
  });
  await waitFor(() => expect(client.getMutationCache().getAll()).toHaveLength(0));
});
