import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { focusManager } from '@tanstack/react-query';
import useIncident from '../../../../../src/features/incidents/hooks/useIncident';
import useIncidents from '../../../../../src/features/incidents/hooks/useIncidents';
import useIncidentEvents from '../../../../../src/features/incidents/hooks/useIncidentEvents';
import type { IncidentEventSort } from '../../../../../src/features/incidents/types/incident.types';
import { installFakeApi } from '../../../../fakeApi';
import { createQueryWrapper } from '../../../../queryWrapper';

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
});
afterEach(() => {
  focusManager.setFocused(undefined);
  vi.useRealTimers();
});

const wait = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

test('an open incident is loaded again every 5 seconds', async () => {
  const api = installFakeApi();
  const { result } = renderHook(() => useIncident('incident-001'), { wrapper: createQueryWrapper() });
  await waitFor(() => expect(result.current.status).toBe('ready'));

  api.state.incidents = api.state.incidents.map((item) => (item.id === 'incident-001' ? { ...item, status: 'investigating' } : item));
  await wait(5_100);

  await waitFor(() => expect(result.current.incident?.status).toBe('investigating'));
});

test('a hidden tab does not ask', async () => {
  const api = installFakeApi();
  const { result } = renderHook(() => useIncident('incident-001'), { wrapper: createQueryWrapper() });
  await waitFor(() => expect(result.current.status).toBe('ready'));

  act(() => focusManager.setFocused(false));
  await wait(20_000);

  expect(api.requests).toHaveLength(1);
});

test('an unknown incident is not asked for again', async () => {
  const api = installFakeApi();
  const { result } = renderHook(() => useIncident('missing'), { wrapper: createQueryWrapper() });
  await waitFor(() => expect(result.current.isNotFound).toBe(true));

  await wait(20_000);

  expect(api.requests).toHaveLength(1);
});

test('a failed refresh keeps the incident on screen, and the next one works again', async () => {
  const api = installFakeApi();
  const { result } = renderHook(() => useIncident('incident-001'), { wrapper: createQueryWrapper() });
  await waitFor(() => expect(result.current.status).toBe('ready'));

  api.setOffline(true);
  await wait(5_100);
  expect(result.current.status).toBe('ready');
  expect(result.current.isRefreshFailed).toBe(true);
  api.setOffline(false);
  await wait(5_100);

  await waitFor(() => expect(result.current.isRefreshFailed).toBe(false));
});

test.each([
  [true, 2],
  [false, 1],
])('the list with poll %s is asked for %i time(s) in 10 seconds', async (poll, count) => {
  const api = installFakeApi();
  const { result } = renderHook(() => useIncidents('project-001', { poll }), { wrapper: createQueryWrapper() });
  await waitFor(() => expect(result.current.status).toBe('ready'));

  await wait(9_000);
  expect(api.requests).toHaveLength(1);
  await wait(1_500);

  expect(api.requests).toHaveLength(count);
});

test.each<[number, IncidentEventSort, number]>([
  [1, 'newest', 2],
  [2, 'newest', 1],
  [1, 'oldest', 1],
])('events page %i sorted by %s is asked for %i time(s) in 5 seconds', async (page, sort, count) => {
  const api = installFakeApi();
  const { result } = renderHook(() => useIncidentEvents('incident-001', { page, limit: 10, sort }), { wrapper: createQueryWrapper() });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));

  await wait(5_500);

  expect(api.requests).toHaveLength(count);
});
