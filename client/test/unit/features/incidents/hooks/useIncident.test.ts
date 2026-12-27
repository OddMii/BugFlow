import { act, renderHook, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import useIncident from '../../../../../src/features/incidents/hooks/useIncident';
import useIncidents from '../../../../../src/features/incidents/hooks/useIncidents';
import { createQueryWrapper } from '../../../../queryWrapper';
import { installFakeApi, seedIncidents } from '../../../../fakeApi';

test('loads one incident from the server', async () => {
  const api = installFakeApi();

  const { result } = renderHook(() => useIncident('incident-001'), { wrapper: createQueryWrapper() });
  expect(result.current.status).toBe('loading');
  await waitFor(() => expect(result.current.status).toBe('ready'));

  expect(result.current.incident).toMatchObject({ id: 'incident-001', title: 'Checkout button not responding' });
  expect(api.requests).toContainEqual(expect.objectContaining({ method: 'GET', path: '/api/incidents/incident-001' }));
});

test('reports the server message for an unknown incident', async () => {
  installFakeApi();

  const { result } = renderHook(() => useIncident('missing'), { wrapper: createQueryWrapper() });
  await waitFor(() => expect(result.current.status).toBe('error'));

  expect(result.current.error).toBe('Incident not found');
  expect(result.current.incident).toBeUndefined();
});

test('reports an error when the server cannot be reached, and loads again on reload', async () => {
  const api = installFakeApi();
  api.setOffline(true);

  const { result } = renderHook(() => useIncident('incident-001'), { wrapper: createQueryWrapper() });
  await waitFor(() => expect(result.current.status).toBe('error'));
  expect(result.current.error).toMatch(/Cannot reach the server/);

  api.setOffline(false);
  act(() => result.current.reload());
  await waitFor(() => expect(result.current.status).toBe('ready'));
});

test('reports an error when the answer is not an incident', async () => {
  const api = installFakeApi();
  api.state.incidents[0] = { id: 'incident-001', nope: true } as never;

  const { result } = renderHook(() => useIncident('incident-001'), { wrapper: createQueryWrapper() });
  await waitFor(() => expect(result.current.status).toBe('error'));

  expect(result.current.error).toMatch(/cannot read/);
});

test('follows a status change made through useIncidents', async () => {
  installFakeApi();

  const { result } = renderHook(() => ({ one: useIncident('incident-001'), all: useIncidents('project-001') }), { wrapper: createQueryWrapper() });
  await waitFor(() => expect(result.current.one.status).toBe('ready'));
  await waitFor(() => expect(result.current.all.status).toBe('ready'));

  await act(async () => {
    await result.current.all.updateIncidentStatus('incident-001', 'investigating');
  });
  await waitFor(() => expect(result.current.one.incident?.status).toBe('investigating'));
});

test('keeps the latest event through a status change, and then loads the newest one', async () => {
  const eventWith = (id: string) => ({ id, incidentId: 'incident-001', projectId: 'project-001', type: 'error', message: 'Boom', timestamp: '2026-12-26T10:00:00Z', receivedAt: '2026-12-26T10:00:00Z' });
  const incident = { ...seedIncidents()[0], source: 'automatic' as const, latestEventId: 'event-1', latestEvent: eventWith('event-1') };
  const api = installFakeApi({ incidents: [incident] });
  const seen: (string | undefined)[] = [];
  const { result } = renderHook(
    () => {
      const one = useIncident(incident.id);
      if (one.incident) seen.push(one.incident.latestEvent?.id);
      return { one, all: useIncidents(incident.projectId) };
    },
    { wrapper: createQueryWrapper() },
  );
  await waitFor(() => expect(result.current.one.status).toBe('ready'));
  await waitFor(() => expect(result.current.all.status).toBe('ready'));
  api.state.incidents[0] = { ...incident, latestEventId: 'event-2', latestEvent: eventWith('event-2') };

  await act(async () => {
    await result.current.all.updateIncidentStatus(incident.id, 'investigating');
  });

  await waitFor(() => expect(result.current.one.incident?.latestEvent?.id).toBe('event-2'));
  expect(result.current.one.incident?.status).toBe('investigating');
  expect(seen).not.toContain(undefined);
});
