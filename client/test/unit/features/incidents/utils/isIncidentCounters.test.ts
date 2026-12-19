import { expect, test } from 'vitest';
import { isIncidentCounters } from '../../../../../src/features/incidents/utils/isIncidentCounters';

test('accepts only an object of positive whole numbers', () => {
  expect(isIncidentCounters({})).toBe(true);
  expect(isIncidentCounters({ 'project-001': 3 })).toBe(true);
  for (const value of [null, [1], 3, { a: '3' }, { a: 0 }, { a: 1.5 }]) {
    expect(isIncidentCounters(value)).toBe(false);
  }
});
