import { renderHook } from '@testing-library/react';
import { expect, test } from 'vitest';
import useProjects, { PROJECTS_STORAGE_KEY } from '../../../../../src/features/projects/hooks/useProjects';

const saved = { id: '1', name: 'Mine', description: 'd', technologies: ['React'], createdAt: 'c', updatedAt: 'u' };

test('a project saved without environments is kept and gets the default ones', () => {
  window.localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify([saved]));

  const { result } = renderHook(() => useProjects([]));

  expect(result.current.projects).toHaveLength(1);
  expect(result.current.projects[0].name).toBe('Mine');
  expect(result.current.projects[0].environments.map((environment) => environment.name)).toEqual([
    'Development', 'Staging', 'Production',
  ]);
  window.localStorage.clear();
});
