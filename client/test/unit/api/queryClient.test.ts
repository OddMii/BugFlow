import { expect, test } from 'vitest';
import { ApiError } from '../../../src/api/apiClient';
import { createQueryClient, shouldRetry } from '../../../src/api/queryClient';

test('sets the query and mutation defaults', () => {
  const options = createQueryClient().getDefaultOptions();
  expect(options.queries?.staleTime).toBe(30_000);
  expect(options.queries?.refetchOnWindowFocus).toBe(true);
  expect(options.queries?.refetchOnReconnect).toBe(true);
  expect(options.mutations?.retry).toBe(false);
});

test('retries network and server errors twice', () => {
  expect(shouldRetry(0, new Error('offline'))).toBe(true);
  expect(shouldRetry(1, new ApiError('boom', 503))).toBe(true);
  expect(shouldRetry(2, new ApiError('boom', 503))).toBe(false);
});

test('does not retry a 4xx answer', () => {
  expect(shouldRetry(0, new ApiError('missing', 404))).toBe(false);
});
