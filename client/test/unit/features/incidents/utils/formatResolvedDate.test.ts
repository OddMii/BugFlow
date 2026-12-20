import { expect, test } from 'vitest';
import { formatResolvedDate } from '../../../../../src/features/incidents/utils/formatResolvedDate';

test('formats the date and time of a resolution', () => {
  expect(formatResolvedDate(new Date(2026, 11, 20, 12, 30).toISOString())).toBe('Dec 20, 2026 · 12:30 PM');
});

test('returns nothing for a value that is not a date', () => {
  expect(formatResolvedDate('yesterday')).toBeUndefined();
});
