import { expect, test } from 'vitest';
import filterProjectsByName from '../../../../../src/features/projects/utils/filterProjectsByName';
import type { Project } from '../../../../../src/pages/types/project.types';

const projects = [{ id: '1', name: 'ShopSphere' }, { id: '2', name: 'TaskFlow' }] as Project[];

test('returns every project for an empty or blank search', () => {
  expect(filterProjectsByName(projects, '')).toEqual(projects);
  expect(filterProjectsByName(projects, '   ')).toEqual(projects);
});

test('matches part of the name, ignoring case and surrounding spaces', () => {
  expect(filterProjectsByName(projects, ' SHOP ')).toEqual([projects[0]]);
  expect(filterProjectsByName(projects, 'flow')).toEqual([projects[1]]);
});

test('returns nothing when no name matches', () => {
  expect(filterProjectsByName(projects, 'zzz')).toEqual([]);
});

test('matches the full name', () => {
  expect(filterProjectsByName(projects, 'TaskFlow')).toEqual([projects[1]]);
});

test('does not change the original array', () => {
  const original = [...projects];
  filterProjectsByName(projects, 'shop');

  expect(projects).toEqual(original);
});
