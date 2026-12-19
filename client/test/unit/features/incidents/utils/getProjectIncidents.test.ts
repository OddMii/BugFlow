import { expect, test } from 'vitest';
import { createIncident, type IncidentDraft } from '../../../../../src/features/incidents/utils/createIncident';
import { getProjectIncidents } from '../../../../../src/features/incidents/utils/getProjectIncidents';

const draft: IncidentDraft = { title: 'Bug', description: 'Broken', category: 'Logic', severity: 'Low', environmentId: null };
const make = (projectId: string, number: number, day: number) =>
  createIncident(draft, projectId, number, new Date(Date.UTC(2026, 0, day)));

test('returns only the incidents of the project, newest first', () => {
  const incidents = [make('a', 1, 1), make('b', 1, 4), make('a', 3, 3), make('a', 2, 2)];

  expect(getProjectIncidents(incidents, 'a').map((incident) => incident.number)).toEqual([3, 2, 1]);
  expect(getProjectIncidents(incidents, 'nope')).toEqual([]);
});

test('builds a code with at least 3 digits', () => {
  const incidents = [make('a', 7, 3), make('a', 42, 2), make('a', 1234, 1)];

  expect(getProjectIncidents(incidents, 'a').map((incident) => incident.code)).toEqual(['BUG-007', 'BUG-042', 'BUG-1234']);
});

test('does not change the order of the given list', () => {
  const incidents = [make('a', 1, 1), make('a', 2, 2)];

  getProjectIncidents(incidents, 'a');

  expect(incidents.map((incident) => incident.number)).toEqual([1, 2]);
});
