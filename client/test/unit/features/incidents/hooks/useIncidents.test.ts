import { act, renderHook, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import useIncidents from '../../../../../src/features/incidents/hooks/useIncidents';
import { createQueryWrapper } from '../../../../queryWrapper';
import { installFakeApi } from '../../../../fakeApi';

const load = async (projectId = 'project-001') => {
  const api = installFakeApi();
  const view = renderHook(() => useIncidents(projectId), { wrapper: createQueryWrapper() });
  await waitFor(() => expect(view.result.current.status).toBe('ready'));
  return { api, ...view };
};

test('loads only the incidents of the project, newest first, with their BUG codes', async () => {
  const { result } = await load();

  expect(result.current.incidents.length).toBeGreaterThan(0);
  expect(result.current.incidents.every((item) => item.projectId === 'project-001')).toBe(true);
  expect(result.current.incidents.map((item) => item.code)).toEqual(['BUG-002', 'BUG-001']);
});

test('a status change is stored by the server with its history and does not touch the other incidents', async () => {
  const { api, result } = await load();

  await act(async () => {
    await result.current.updateIncidentStatus('incident-001', 'investigating');
  });
  await act(async () => {
    await result.current.updateIncidentStatus('incident-001', 'resolved', ' Fixed. ');
  });

  const changed = result.current.incidents.find((item) => item.id === 'incident-001');
  const other = result.current.incidents.find((item) => item.id === 'incident-002');
  expect(changed?.status).toBe('resolved');
  expect(changed?.resolutionNote).toBe('Fixed.');
  expect(changed?.statusHistory?.map((item) => item.newStatus)).toEqual(['investigating', 'resolved']);
  expect(other?.statusHistory).toBeUndefined();
  expect(api.requests.filter((request) => request.path.endsWith('/status')).map((request) => request.body)).toEqual([
    { status: 'investigating' },
    { status: 'resolved', resolutionNote: 'Fixed.' },
  ]);
});

test('a note is never sent with a status other than resolved', async () => {
  const { api, result } = await load();

  await act(async () => {
    await result.current.updateIncidentStatus('incident-001', 'investigating', 'Looking into it');
  });

  expect(api.requests.find((request) => request.path.endsWith('/status'))?.body).toEqual({ status: 'investigating' });
});

test('adding, editing and deleting go through the server and update the list', async () => {
  const { api, result } = await load();
  const draft = { title: 'New bug', description: 'It broke.', category: 'Logic', severity: 'Low', environmentId: null } as const;

  await act(async () => {
    await result.current.addIncident(draft);
  });
  await waitFor(() => expect(result.current.incidents[0]).toMatchObject({ title: 'New bug', code: 'BUG-003', status: 'open' }));
  expect(api.requests.find((request) => request.method === 'POST')?.body).toMatchObject({ projectId: 'project-001', title: 'New bug' });

  const id = result.current.incidents[0].id;
  await act(async () => {
    await result.current.editIncident(id, { ...draft, title: 'Renamed' });
  });
  await waitFor(() => expect(result.current.incidents[0].title).toBe('Renamed'));

  await act(async () => {
    await result.current.deleteIncident(id);
  });
  await waitFor(() => expect(result.current.incidents.map((item) => item.code)).toEqual(['BUG-002', 'BUG-001']));
  expect(api.state.incidents.some((item) => item.id === id)).toBe(false);
});

test('a refused status change rejects and keeps the incident as it was', async () => {
  const { api, result } = await load();
  api.failNextChange(409, 'This status change is not allowed.');

  await act(async () => {
    await expect(result.current.updateIncidentStatus('incident-001', 'resolved')).rejects.toThrow('not allowed');
  });

  expect(result.current.incidents.find((item) => item.id === 'incident-001')?.status).toBe('open');
});

test('after every accepted change the list is loaded again, so it cannot keep data an older request brought', async () => {
  const { api, result } = await load();
  const draft = { title: 'New bug', description: 'It broke.', category: 'Logic', severity: 'Low', environmentId: null } as const;
  const listLoads = () => api.requests.filter((request) => request.method === 'GET' && request.path.startsWith('/api/incidents?')).length;

  const changes = [
    () => result.current.addIncident(draft),
    () => result.current.editIncident('incident-001', { ...draft, title: 'Renamed' }),
    () => result.current.updateIncidentStatus('incident-001', 'investigating'),
    () => result.current.deleteIncident('incident-002'),
  ];
  for (const change of changes) {
    const before = listLoads();
    await act(async () => {
      await change();
    });
    await waitFor(() => expect(listLoads()).toBe(before + 1));
  }
});

test('a refused change does not load the list again', async () => {
  const { api, result } = await load();
  api.failNextChange(409, 'This status change is not allowed.');
  const before = api.requests.length;

  await act(async () => {
    await expect(result.current.updateIncidentStatus('incident-001', 'resolved')).rejects.toThrow();
  });

  expect(api.requests.length).toBe(before + 1);
});
