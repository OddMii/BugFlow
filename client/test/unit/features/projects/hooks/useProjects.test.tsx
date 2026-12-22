import type { ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import useProjects from '../../../../../src/features/projects/hooks/useProjects';
import { createQueryWrapper, createTestQueryClient } from '../../../../queryWrapper';
import { installFakeApi } from '../../../../fakeApi';

test('loads the projects from the server', async () => {
  installFakeApi();

  const { result } = renderHook(() => useProjects(), { wrapper: createQueryWrapper() });
  expect(result.current.status).toBe('loading');
  await waitFor(() => expect(result.current.status).toBe('ready'));

  expect(result.current.projects).toHaveLength(12);
});

test('reports an error when the server cannot be reached, and loads again on reload', async () => {
  const api = installFakeApi();
  api.setOffline(true);

  const { result } = renderHook(() => useProjects(), { wrapper: createQueryWrapper() });
  await waitFor(() => expect(result.current.status).toBe('error'));
  expect(result.current.error).toMatch(/Cannot reach the server/);
  expect(result.current.projects).toEqual([]);

  api.setOffline(false);
  act(() => result.current.reload());
  await waitFor(() => expect(result.current.status).toBe('ready'));
  expect(result.current.projects).toHaveLength(12);
});

test('reports an error when the answer is not a list of projects', async () => {
  const api = installFakeApi();
  api.state.projects.push({ nope: true } as never);

  const { result } = renderHook(() => useProjects(), { wrapper: createQueryWrapper() });
  await waitFor(() => expect(result.current.status).toBe('error'));

  expect(result.current.error).toMatch(/cannot read/);
});

test('adding a project puts the one the server made first', async () => {
  const api = installFakeApi();
  const { result } = renderHook(() => useProjects(), { wrapper: createQueryWrapper() });
  await waitFor(() => expect(result.current.status).toBe('ready'));

  await act(async () => {
    await result.current.addProject({ name: 'Orbit', description: 'Tracks satellites', technologies: ['React'] });
  });

  await waitFor(() => expect(result.current.projects[0]).toMatchObject({ name: 'Orbit', id: expect.stringMatching(/^project-new-/) }));
  expect(api.state.projects[0].name).toBe('Orbit');
});

test('a refused change rejects with the server message and leaves the list as it was', async () => {
  const api = installFakeApi();
  const { result } = renderHook(() => useProjects(), { wrapper: createQueryWrapper() });
  await waitFor(() => expect(result.current.status).toBe('ready'));
  api.failNextChange(409, 'A project with this name already exists.');

  await act(async () => {
    await expect(result.current.deleteProject('project-001')).rejects.toThrow('A project with this name already exists.');
  });

  expect(result.current.projects).toHaveLength(12);
});

const incidentsKey = ['incidents', 'project-001'];
const detailKey = ['incidents', 'detail', 'incident-001'];
const otherDetailKey = ['incidents', 'detail', 'incident-other'];

const loadWithCachedIncidents = async () => {
  const api = installFakeApi();
  const client = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const view = renderHook(() => useProjects(), { wrapper });
  await waitFor(() => expect(view.result.current.status).toBe('ready'));
  client.setQueryData(incidentsKey, [{ id: 'incident-001' }]);
  client.setQueryData(detailKey, { id: 'incident-001', projectId: 'project-001' });
  client.setQueryData(otherDetailKey, { id: 'incident-other', projectId: 'project-002' });
  return { api, client, ...view };
};

test('saving a project marks the cached incidents stale, because removed environments become unknown in them', async () => {
  const { client, result } = await loadWithCachedIncidents();
  const project = result.current.projects[0];

  await act(async () => {
    await result.current.updateProject({ ...project, environments: [] });
  });

  expect(client.getQueryState(incidentsKey)?.isInvalidated).toBe(true);
  expect(client.getQueryState(detailKey)?.isInvalidated).toBe(true);
});

test('deleting a project removes its incidents from the cache and keeps those of other projects', async () => {
  const { client, result } = await loadWithCachedIncidents();

  await act(async () => {
    await result.current.deleteProject('project-001');
  });

  expect(client.getQueryData(incidentsKey)).toBeUndefined();
  expect(client.getQueryData(detailKey)).toBeUndefined();
  expect(client.getQueryData(otherDetailKey)).toBeDefined();
});
