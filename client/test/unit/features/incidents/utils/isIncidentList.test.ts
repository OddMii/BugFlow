import { expect, test } from 'vitest';
import incidents from '../../../../fixtures/incidents.json';
import { isIncidentList } from '../../../../../src/features/incidents/utils/isIncidentList';

const [valid] = incidents;
const isValidWith = (changes: Record<string, unknown>) => isIncidentList([{ ...valid, ...changes }]);

test('accepts an empty list and the mock incidents', () => {
  expect(isIncidentList([])).toBe(true);
  expect(isIncidentList(incidents)).toBe(true);
});

test('accepts missing optional details and an unknown environment', () => {
  expect(
    isValidWith({
      environmentId: null,
      stepsToReproduce: undefined,
      expectedBehavior: undefined,
      actualBehavior: undefined,
      affectedUrl: undefined,
    }),
  ).toBe(true);
});

test('rejects anything that is not a list of objects', () => {
  for (const value of [null, undefined, 'text', 3, {}, valid, [null], ['text']]) {
    expect(isIncidentList(value)).toBe(false);
  }
});

test.each(['id', 'projectId', 'title', 'description', 'createdAt', 'updatedAt'])('requires %s as a string', (key) => {
  expect(isValidWith({ [key]: undefined })).toBe(false);
  expect(isValidWith({ [key]: 1 })).toBe(false);
});

test.each(['stepsToReproduce', 'expectedBehavior', 'actualBehavior', 'affectedUrl'])(
  'rejects %s that is not a string',
  (key) => {
    expect(isValidWith({ [key]: 1 })).toBe(false);
    expect(isValidWith({ [key]: null })).toBe(false);
  },
);

test.each([
  ['number', 0],
  ['number', 1.5],
  ['number', '1'],
  ['category', 'Database'],
  ['severity', 'Urgent'],
  ['status', 'closed'],
  ['source', 'monitoring'],
  ['environmentId', undefined],
  ['environmentId', 1],
])('rejects %s = %s', (key, value) => {
  expect(isValidWith({ [key]: value })).toBe(false);
});

const eventFields = {
  fingerprint: 'abc',
  occurrenceCount: 3,
  firstSeenAt: '2026-12-15T10:00:00Z',
  lastSeenAt: '2026-12-16T10:00:00Z',
  latestEventId: 'event-1',
};

test('accepts an automatic incident with its event fields', () => {
  expect(isValidWith({ source: 'automatic', ...eventFields })).toBe(true);
});

test.each(Object.keys(eventFields))('rejects %s of the wrong type', (key) => {
  expect(isValidWith({ source: 'automatic', ...eventFields, [key]: true })).toBe(false);
  expect(isValidWith({ source: 'automatic', ...eventFields, [key]: null })).toBe(false);
});

test('one invalid incident rejects the whole list', () => {
  expect(isIncidentList([valid, { ...valid, severity: 'Urgent' }])).toBe(false);
});

test.each(['open', 'investigating', 'resolved'])('accepts the status %s', (status) => {
  expect(isValidWith({ status })).toBe(true);
});

const change = { id: 'history-001', previousStatus: 'open', newStatus: 'investigating', changedAt: '2026-12-15T10:00:00Z' };

test('accepts resolution details and a status history', () => {
  expect(
    isValidWith({
      status: 'resolved',
      resolvedAt: '2026-12-16T10:00:00Z',
      resolutionNote: 'Fixed the click handler.',
      statusHistory: [change, { ...change, previousStatus: 'investigating', newStatus: 'resolved' }],
    }),
  ).toBe(true);
  expect(isValidWith({ statusHistory: [] })).toBe(true);
});

test.each(['user', 'system'])('accepts a status change triggered by %s', (triggeredBy) => {
  expect(isValidWith({ statusHistory: [{ ...change, triggeredBy }] })).toBe(true);
});

test.each(['resolvedAt', 'resolutionNote'])('rejects %s that is not a string', (key) => {
  expect(isValidWith({ [key]: 1 })).toBe(false);
  expect(isValidWith({ [key]: null })).toBe(false);
});

test.each([
  null,
  'text',
  [null],
  [{ ...change, id: undefined }],
  [{ ...change, previousStatus: 'closed' }],
  [{ ...change, newStatus: undefined }],
  [{ ...change, changedAt: 1 }],
  [{ ...change, triggeredBy: 'robot' }],
])('rejects the status history %j', (statusHistory) => {
  expect(isValidWith({ statusHistory })).toBe(false);
});
