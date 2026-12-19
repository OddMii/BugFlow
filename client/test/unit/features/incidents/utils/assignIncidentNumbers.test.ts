import { expect, test } from 'vitest';
import { assignIncidentNumbers, getNextIncidentNumber } from '../../../../../src/features/incidents/utils/assignIncidentNumbers';
import { createIncident, type IncidentDraft } from '../../../../../src/features/incidents/utils/createIncident';

const draft: IncidentDraft = { title: 'Bug', description: 'Broken', category: 'Logic', severity: 'Low', environmentId: null };
const make = (projectId: string, number: number, day: number) =>
  createIncident(draft, projectId, number, new Date(Date.UTC(2026, 0, day)));
const unnumbered = (projectId: string, day: number) => ({ ...make(projectId, 1, day), number: undefined });

test('numbers old incidents per project by creation time and keeps their order', () => {
  const result = assignIncidentNumbers([unnumbered('a', 3), unnumbered('b', 2), unnumbered('a', 1)]);

  expect(result.map((incident) => [incident.projectId, incident.number])).toEqual([['a', 2], ['b', 1], ['a', 1]]);
});

test('keeps existing numbers and continues after the highest one', () => {
  const result = assignIncidentNumbers([make('a', 5, 1), unnumbered('a', 2)]);

  expect(result.map((incident) => incident.number)).toEqual([5, 6]);
});

test('the next number skips gaps left by deleted incidents', () => {
  expect(getNextIncidentNumber([make('a', 2, 1), make('a', 3, 2)], 'a')).toBe(4);
  expect(getNextIncidentNumber([], 'a')).toBe(1);
});

test('the next number is higher than any deleted one of the same project', () => {
  expect(getNextIncidentNumber([make('a', 1, 1)], 'a', { a: 4 })).toBe(5);
  expect(getNextIncidentNumber([make('a', 6, 1)], 'a', { a: 4 })).toBe(7);
  expect(getNextIncidentNumber([], 'a', { b: 9 })).toBe(1);
});
