import { expect, test } from 'vitest';
import { getActivityEvents } from '../../../../../src/features/incidents/utils/getActivityEvents';
import type { Incident } from '../../../../../src/features/incidents/types/incident.types';

const base: Incident = {
  id: 'i', projectId: 'p', number: 1, title: 't', description: '', category: 'Logic', severity: 'Low',
  status: 'open', environmentId: null, source: 'manual', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z',
};

test('an incident with no history has only the creation event', () => {
  expect(getActivityEvents(base)).toEqual([{ id: 'created', kind: 'created', actor: 'user', at: base.createdAt }]);
});

test('lists changes newest first, creation last, with the right kinds', () => {
  const incident: Incident = {
    ...base,
    statusHistory: [
      { id: 'a', previousStatus: 'open', newStatus: 'investigating', changedAt: '2026-01-02T00:00:00Z' },
      { id: 'b', previousStatus: 'investigating', newStatus: 'resolved', changedAt: '2026-01-03T00:00:00Z' },
      { id: 'c', previousStatus: 'resolved', newStatus: 'open', changedAt: '2026-01-04T00:00:00Z' },
      { id: 'd', previousStatus: 'investigating', newStatus: 'open', changedAt: '2026-01-05T00:00:00Z' },
    ],
  };
  expect(getActivityEvents(incident).map((e) => [e.id, e.kind])).toEqual([
    ['d', 'opened'], ['c', 'reopened'], ['b', 'resolved'], ['a', 'investigating'], ['created', 'created'],
  ]);
});

test('the current resolution takes the incident note when the record has none', () => {
  const incident: Incident = {
    ...base, status: 'resolved', resolutionNote: 'Fixed it',
    statusHistory: [{ id: 'b', previousStatus: 'open', newStatus: 'resolved', changedAt: '2026-01-03T00:00:00Z' }],
  };
  expect(getActivityEvents(incident)[0]?.note).toBe('Fixed it');
});

test('an older resolution does not take the current note', () => {
  const incident: Incident = {
    ...base, status: 'open', resolutionNote: 'stale',
    statusHistory: [{ id: 'b', previousStatus: 'open', newStatus: 'resolved', changedAt: '2026-01-03T00:00:00Z' }],
  };
  expect(getActivityEvents(incident)[0]?.note).toBeUndefined();
});

test('an automatic reopening shows its own note', () => {
  const incident: Incident = {
    ...base, source: 'automatic',
    statusHistory: [
      { id: 'a', previousStatus: 'open', newStatus: 'resolved', changedAt: '2026-01-02T00:00:00Z', note: 'Fixed', triggeredBy: 'user' },
      { id: 'b', previousStatus: 'resolved', newStatus: 'open', changedAt: '2026-01-03T00:00:00Z', note: 'A new matching error was received.', triggeredBy: 'system' },
    ],
  };
  expect(getActivityEvents(incident).map((e) => [e.kind, e.note])).toEqual([
    ['reopened', 'A new matching error was received.'], ['resolved', 'Fixed'], ['created', undefined],
  ]);
});

test('the note on a record wins', () => {
  const incident: Incident = {
    ...base, status: 'resolved', resolutionNote: 'other',
    statusHistory: [{ id: 'b', previousStatus: 'open', newStatus: 'resolved', changedAt: '2026-01-03T00:00:00Z', note: 'own' }],
  };
  expect(getActivityEvents(incident)[0]?.note).toBe('own');
});

test('the system creates an automatic incident and the user a manual one', () => {
  expect(getActivityEvents(base)[0]?.actor).toBe('user');
  expect(getActivityEvents({ ...base, source: 'automatic' })[0]?.actor).toBe('system');
});

test('a change takes its actor from triggeredBy, and older records belong to the user', () => {
  const incident: Incident = {
    ...base, source: 'automatic',
    statusHistory: [
      { id: 'old', previousStatus: 'open', newStatus: 'resolved', changedAt: '2026-01-02T00:00:00Z' },
      { id: 'auto', previousStatus: 'resolved', newStatus: 'open', changedAt: '2026-01-03T00:00:00Z', triggeredBy: 'system' },
      { id: 'new', previousStatus: 'open', newStatus: 'investigating', changedAt: '2026-01-04T00:00:00Z', triggeredBy: 'user' },
    ],
  };
  expect(getActivityEvents(incident).map((e) => [e.id, e.actor])).toEqual([
    ['new', 'user'], ['auto', 'system'], ['old', 'user'], ['created', 'system'],
  ]);
});
