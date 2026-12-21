import { expect, test } from 'vitest';
import { createProject, toEnvironmentInput, updateProject } from '../../../../../src/features/projects/api/projectsApi';
import { installFakeApi, seedProjects } from '../../../../fakeApi';

test('sends the id of an environment the server knows, and no id for a new one', () => {
  expect(
    toEnvironmentInput([
      { id: '64b000000000000000000001', name: 'Development' },
      { id: 'env-1734700000000', name: 'QA' },
    ]),
  ).toEqual([{ id: '64b000000000000000000001', name: 'Development' }, { name: 'QA' }]);
});

test('a new project is sent without id or dates, with the default environments', async () => {
  const api = installFakeApi();

  await createProject({ name: 'Orbit', description: 'Tracks satellites', technologies: ['React'], icon: 'globe' });

  expect(api.requests[0].body).toEqual({
    name: 'Orbit',
    icon: 'globe',
    description: 'Tracks satellites',
    technologies: ['React'],
    websiteUrl: '',
    environments: [{ name: 'Development' }, { name: 'Staging' }, { name: 'Production' }],
  });
});

test('an update sends only the fields the user can change, and an empty website to clear it', async () => {
  const api = installFakeApi();
  const [project] = seedProjects();

  await updateProject({ ...project, websiteUrl: undefined });

  expect(api.requests[0]).toMatchObject({ method: 'PATCH', path: `/api/projects/${project.id}` });
  expect(Object.keys(api.requests[0].body ?? {}).sort()).toEqual(
    ['description', 'environments', 'icon', 'name', 'technologies', 'websiteUrl'],
  );
  expect(api.requests[0].body?.websiteUrl).toBe('');
});
