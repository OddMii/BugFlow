import { expect, test } from 'vitest';
import sortProjects from '../../../../../src/features/projects/utils/sortProjects';
import type { Project } from '../../../../../src/pages/types/project.types';

const make = (name: string, createdAt: string, updatedAt: string): Project => ({
  id: name,
  name,
  description: '',
  technologies: [],
  environments: [],
  createdAt,
  updatedAt,
});

const beta = make('beta', '2026-01-02T00:00:00Z', '2026-03-01T00:00:00Z');
const alpha = make('Alpha', '2026-01-03T00:00:00Z', '2026-02-01T00:00:00Z');
const gamma = make('Gamma', '2026-01-01T00:00:00Z', '2026-04-01T00:00:00Z');
const projects = [beta, alpha, gamma];
const names = (list: Project[]) => list.map((project) => project.name);

test('sorts by name A–Z regardless of letter case', () => {
  expect(names(sortProjects(projects, 'name-asc'))).toEqual(['Alpha', 'beta', 'Gamma']);
});

test('sorts by name Z–A regardless of letter case', () => {
  expect(names(sortProjects(projects, 'name-desc'))).toEqual(['Gamma', 'beta', 'Alpha']);
});

test('sorts newest and oldest by creation date', () => {
  expect(names(sortProjects(projects, 'newest'))).toEqual(['Alpha', 'beta', 'Gamma']);
  expect(names(sortProjects(projects, 'oldest'))).toEqual(['Gamma', 'beta', 'Alpha']);
});

test('sorts by last update, most recent first', () => {
  expect(names(sortProjects(projects, 'updated'))).toEqual(['Gamma', 'beta', 'Alpha']);
});

test('does not change the original array', () => {
  const original = [...projects];
  const result = sortProjects(projects, 'name-asc');

  expect(projects).toEqual(original);
  expect(result).not.toBe(projects);
});

test('handles an empty list', () => {
  expect(sortProjects([], 'name-asc')).toEqual([]);
});
