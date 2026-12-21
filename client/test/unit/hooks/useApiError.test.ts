import { act, renderHook } from '@testing-library/react';
import { expect, test } from 'vitest';
import { ApiError } from '../../../src/api/apiClient';
import useApiError from '../../../src/hooks/useApiError';

test('returns the result of a request that worked and keeps no error', async () => {
  const { result } = renderHook(() => useApiError());

  let value: string | undefined;
  await act(async () => {
    value = await result.current.attempt(async () => 'done');
  });

  expect(value).toBe('done');
  expect(result.current.error).toBeUndefined();
});

test('keeps the message of a failed request until it is cleared', async () => {
  const { result } = renderHook(() => useApiError());

  let value: string | undefined = 'unset';
  await act(async () => {
    value = await result.current.attempt(async () => {
      throw new ApiError('Not allowed', 409);
    });
  });
  expect(value).toBeUndefined();
  expect(result.current.error).toBe('Not allowed');

  act(() => result.current.clearError());
  expect(result.current.error).toBeUndefined();
});

test('hides the message of an unexpected error', async () => {
  const { result } = renderHook(() => useApiError());

  await act(async () => {
    await result.current.attempt(async () => {
      throw new Error('stack trace here');
    });
  });

  expect(result.current.error).toBe('Something went wrong. Please try again.');
});
