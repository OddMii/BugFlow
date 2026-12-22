import { act, renderHook } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import useSubmitGuard from '../../../src/hooks/useSubmitGuard';

test('runs the work, shows it is submitting, and is free again afterwards', async () => {
  const { result } = renderHook(() => useSubmitGuard());
  let finish: (value: string) => void = () => undefined;
  const work = vi.fn(() => new Promise<string>((resolve) => { finish = resolve; }));

  let pending: Promise<string | undefined> = Promise.resolve(undefined);
  act(() => { pending = result.current.run(work); });
  expect(result.current.isSubmitting).toBe(true);

  await act(async () => { finish('saved'); await pending; });
  expect(await pending).toBe('saved');
  expect(result.current.isSubmitting).toBe(false);
});

test('ignores a second call while the first is running, even in the same tick', async () => {
  const { result } = renderHook(() => useSubmitGuard());
  let finish: () => void = () => undefined;
  const work = vi.fn(() => new Promise<void>((resolve) => { finish = resolve; }));

  let first: Promise<void | undefined> = Promise.resolve(undefined);
  let second: Promise<void | undefined> = Promise.resolve(undefined);
  act(() => {
    first = result.current.run(work);
    second = result.current.run(work);
  });
  await act(async () => { finish(); await first; });

  expect(work).toHaveBeenCalledTimes(1);
  expect(await second).toBeUndefined();
});

test('is free again after the work failed', async () => {
  const { result } = renderHook(() => useSubmitGuard());

  await act(async () => {
    await result.current.run(async () => { throw new Error('boom'); }).catch(() => undefined);
  });
  expect(result.current.isSubmitting).toBe(false);

  const work = vi.fn(async () => 'ok');
  await act(async () => { await result.current.run(work); });
  expect(work).toHaveBeenCalledTimes(1);
});
