import { act, renderHook, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import useRemoteData from '../../../src/hooks/useRemoteData';

test('goes from loading to ready with the loaded data', async () => {
  const load = async () => ['a'];
  const { result } = renderHook(() => useRemoteData(load));

  expect(result.current.status).toBe('loading');
  await waitFor(() => expect(result.current.status).toBe('ready'));
  expect(result.current.data).toEqual(['a']);
});

test('setData changes the loaded data without loading again', async () => {
  let calls = 0;
  const load = async () => {
    calls += 1;
    return ['a'];
  };
  const { result } = renderHook(() => useRemoteData(load));
  await waitFor(() => expect(result.current.status).toBe('ready'));

  act(() => result.current.setData((current) => [...current, 'b']));

  expect(result.current.data).toEqual(['a', 'b']);
  expect(calls).toBe(1);
});

test('an older answer does not replace a newer one', async () => {
  const resolvers: ((value: string) => void)[] = [];
  const load = () => new Promise<string>((resolve) => resolvers.push(resolve));
  const { result } = renderHook(() => useRemoteData(load));

  act(() => result.current.reload());
  await act(async () => resolvers[1]('new'));
  await act(async () => resolvers[0]('old'));

  expect(result.current.data).toBe('new');
});

test('a failed load gives an error text, not the raw error', async () => {
  const load = async (): Promise<string> => {
    throw new Error('internal details');
  };
  const { result } = renderHook(() => useRemoteData(load));

  await waitFor(() => expect(result.current.status).toBe('error'));
  expect(result.current.error).toBe('Something went wrong. Please try again.');
  expect(result.current.data).toBeUndefined();
});
