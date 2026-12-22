import { act, renderHook } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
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

test('offers a retry only for a failure that may pass, and the retry runs the same work', async () => {
  const { result } = renderHook(() => useApiError());
  const work = vi.fn().mockRejectedValueOnce(new ApiError('Cannot reach the server.', 0)).mockResolvedValue('ok');

  await act(async () => {
    await result.current.attempt(work, { retryable: true });
  });
  expect(result.current.retry).toBeDefined();

  await act(async () => result.current.retry?.());
  expect(work).toHaveBeenCalledTimes(2);
  expect(result.current.error).toBeUndefined();
  expect(result.current.retry).toBeUndefined();
});

test('offers no retry for a refusal or when the work is not retryable', async () => {
  const { result } = renderHook(() => useApiError());

  await act(async () => {
    await result.current.attempt(async () => { throw new ApiError('No', 409); }, { retryable: true });
  });
  expect(result.current.retry).toBeUndefined();

  await act(async () => {
    await result.current.attempt(async () => { throw new ApiError('Down', 503); });
  });
  expect(result.current.retry).toBeUndefined();
});

test('calls onStale when the server says the data is out of date', async () => {
  const onStale = vi.fn();
  const { result } = renderHook(() => useApiError(onStale));

  await act(async () => {
    await result.current.attempt(async () => { throw new ApiError('Not allowed', 409); });
    await result.current.attempt(async () => { throw new ApiError('Missing', 404); });
    await result.current.attempt(async () => { throw new ApiError('Down', 503); });
  });
  expect(onStale).toHaveBeenCalledTimes(2);
});
