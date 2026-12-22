import { expect, test } from 'vitest';
import countIncidentsByStatus from '../../../../../src/features/incidents/utils/countIncidentsByStatus';
import type { Incident } from '../../../../../src/features/incidents/types/incident.types';

const make = (status: Incident['status']): Incident => ({
  id: status, projectId: 'p', number: 1, title: 't', description: '', category: 'Logic', severity: 'Low',
  status, environmentId: null, source: 'manual', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z',
});

test('returns zeros for an empty list', () => {
  expect(countIncidentsByStatus([])).toEqual({ open: 0, investigating: 0, resolved: 0 });
});

test('counts each status', () => {
  const list = [make('open'), make('open'), make('investigating'), make('resolved'), make('resolved'), make('resolved')];
  expect(countIncidentsByStatus(list)).toEqual({ open: 2, investigating: 1, resolved: 3 });
});
