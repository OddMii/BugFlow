import { expect, test } from 'vitest';
import formatProjectDate from '../../../../../src/features/projects/utils/formatProjectDate';

test('formats a date as month, day and year', () => {
  expect(formatProjectDate('2026-12-01T12:00:00Z')).toBe('Dec 1, 2026');
});
