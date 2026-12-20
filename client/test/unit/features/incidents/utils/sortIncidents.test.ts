import { expect, test } from 'vitest';
import sortIncidents from '../../../../../src/features/incidents/utils/sortIncidents';
import type { IncidentSortKey } from '../../../../../src/features/incidents/constants/incidentSortOptions';
import type { Incident } from '../../../../../src/features/incidents/types/incident.types';

const make = (title: string, created: number, updated: number): Incident => ({
  id: title, projectId: 'p', number: 1, title, description: '', category: 'Logic', severity: 'Low',
  status: 'open', environmentId: null, source: 'manual',
  createdAt: `2026-01-0${created}T00:00:00Z`, updatedAt: `2026-01-0${updated}T00:00:00Z`,
});
const incidents = [make('beta', 1, 9), make('Alpha', 2, 3), make('gamma', 3, 4)];

test.each<[IncidentSortKey, string[]]>([
  ['updated', ['beta', 'gamma', 'Alpha']],
  ['newest', ['gamma', 'Alpha', 'beta']],
  ['oldest', ['beta', 'Alpha', 'gamma']],
])('sorts by %s without changing the input', (sort, expected) => {
  expect(sortIncidents(incidents, sort).map((item) => item.title)).toEqual(expected);
  expect(incidents[0]?.title).toBe('beta');
});

const withSeverity = (title: string, severity: Incident['severity'], updated: number): Incident => ({ ...make(title, 1, updated), severity });
const mixed = [
  withSeverity('medium', 'Medium', 1),
  withSeverity('older high', 'High', 2),
  withSeverity('low', 'Low', 3),
  withSeverity('critical', 'Critical', 4),
  withSeverity('newer high', 'High', 5),
];

test.each<[IncidentSortKey, string[]]>([
  ['severity-desc', ['critical', 'newer high', 'older high', 'medium', 'low']],
  ['severity-asc', ['low', 'medium', 'newer high', 'older high', 'critical']],
])('sorts by %s, last updated first within a severity', (sort, expected) => {
  expect(sortIncidents(mixed, sort).map((item) => item.title)).toEqual(expected);
  expect(mixed[0]?.title).toBe('medium');
});
