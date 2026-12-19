import { expect, test } from 'vitest';
import { isProjectList } from '../../../../../src/features/projects/utils/isProjectList';

const project = { id: '1', name: 'Orbit', description: 'd', technologies: ['React'], createdAt: 'c', updatedAt: 'u' };

test('accepts a list of projects, including an empty one', () => {
  expect(isProjectList([project])).toBe(true);
  expect(isProjectList([])).toBe(true);
});

test('accepts valid environments and rejects broken ones', () => {
  expect(isProjectList([{ ...project, environments: [{ id: 'e', name: 'QA' }] }])).toBe(true);
  expect(isProjectList([{ ...project, environments: 'QA' }])).toBe(false);
  expect(isProjectList([{ ...project, environments: [{ id: 'e' }] }])).toBe(false);
});

test.each([null, {}, [null], [{ ...project, name: 1 }], [{ ...project, technologies: [1] }]])(
  'rejects %j',
  (value) => {
    expect(isProjectList(value)).toBe(false);
  },
);
