import { expect, test } from 'vitest';
import { DEFAULT_INCIDENT_FILTERS, UNKNOWN_ENVIRONMENT, filterIncidents } from '../../../../../src/features/incidents/utils/filterIncidents';
import type { IncidentFilters } from '../../../../../src/features/incidents/utils/filterIncidents';
import type { Incident } from '../../../../../src/features/incidents/types/incident.types';

const base: Incident = {
  id: 'a', projectId: 'p', number: 1, title: 'Checkout fails', description: 'Broken.', category: 'Logic',
  severity: 'High', status: 'open', environmentId: 'prod', source: 'manual',
  createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z',
};
const incidents: Incident[] = [
  base,
  { ...base, id: 'b', title: 'Slow search', category: 'Performance', severity: 'Low', status: 'resolved', environmentId: null },
  { ...base, id: 'c', title: 'Login loop', status: 'investigating', environmentId: 'deleted' },
];
const environments = [{ id: 'prod', name: 'Production' }];

const ids = (changes: Partial<IncidentFilters>) =>
  filterIncidents(incidents, { ...DEFAULT_INCIDENT_FILTERS, ...changes }, environments).map((item) => item.id);

test('keeps everything by default', () => {
  expect(ids({})).toEqual(['a', 'b', 'c']);
});

test('searches the title only, ignoring case and outer spaces', () => {
  expect(ids({ search: '  CHECK ' })).toEqual(['a']);
  expect(ids({ search: 'broken' })).toEqual([]);
});

test('filters by status, severity and environment together', () => {
  expect(ids({ status: 'resolved' })).toEqual(['b']);
  expect(ids({ severity: 'High' })).toEqual(['a', 'c']);
  expect(ids({ environment: 'prod' })).toEqual(['a']);
  expect(ids({ severity: 'High', status: 'investigating' })).toEqual(['c']);
});

test('filters by category', () => {
  expect(ids({ category: 'Performance' })).toEqual(['b']);
  expect(ids({ category: 'Logic', status: 'open' })).toEqual(['a']);
  expect(ids({ category: 'Security' })).toEqual([]);
});

test('a missing or deleted environment counts as unknown', () => {
  expect(ids({ environment: UNKNOWN_ENVIRONMENT })).toEqual(['b', 'c']);
});
