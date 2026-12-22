import { act, renderHook, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import useProject from '../../../../../src/features/projects/hooks/useProject';
import useProjects from '../../../../../src/features/projects/hooks/useProjects';
import { createQueryWrapper } from '../../../../queryWrapper';
import { installFakeApi } from '../../../../fakeApi';

test('loads one project from the server', async () => {
  const api = installFakeApi();

  const { result } = renderHook(() => useProject('project-001'), { wrapper: createQueryWrapper() });
  expect(result.current.status).toBe('loading');
  await waitFor(() => expect(result.current.status).toBe('ready'));

  expect(result.current.project).toMatchObject({ id: 'project-001', name: api.state.projects.find((p) => p.id === 'project-001')?.name });
  expect(api.requests).toContainEqual(expect.objectContaining({ method: 'GET', path: '/api/projects/project-001' }));
});

test('reports the server message for an unknown project', async () => {
  installFakeApi();

  const { result } = renderHook(() => useProject('missing'), { wrapper: createQueryWrapper() });
  await waitFor(() => expect(result.current.status).toBe('error'));

  expect(result.current.error).toBe('Project not found');
  expect(result.current.project).toBeUndefined();
});

test('reports an error when the server cannot be reached, and loads again on reload', async () => {
  const api = installFakeApi();
  api.setOffline(true);

  const { result } = renderHook(() => useProject('project-001'), { wrapper: createQueryWrapper() });
  await waitFor(() => expect(result.current.status).toBe('error'));
  expect(result.current.error).toMatch(/Cannot reach the server/);

  api.setOffline(false);
  act(() => result.current.reload());
  await waitFor(() => expect(result.current.status).toBe('ready'));
});

test('reports an error when the answer is not a project', async () => {
  const api = installFakeApi();
  api.state.projects[0] = { id: api.state.projects[0].id, nope: true } as never;

  const { result } = renderHook(() => useProject(api.state.projects[0].id), { wrapper: createQueryWrapper() });
  await waitFor(() => expect(result.current.status).toBe('error'));

  expect(result.current.error).toMatch(/cannot read/);
});

test('follows an update made through useProjects', async () => {
  installFakeApi();

  const { result } = renderHook(() => ({ one: useProject('project-001'), all: useProjects() }), { wrapper: createQueryWrapper() });
  await waitFor(() => expect(result.current.one.status).toBe('ready'));
  await waitFor(() => expect(result.current.all.status).toBe('ready'));

  await act(async () => {
    const project = result.current.all.projects[0];
    await result.current.all.updateProject({ ...project, id: 'project-001', name: 'Renamed project' });
  });
  await waitFor(() => expect(result.current.one.project?.name).toBe('Renamed project'));
});
