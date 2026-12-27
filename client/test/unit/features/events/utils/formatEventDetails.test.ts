import { expect, test } from 'vitest';
import { formatEventDetails } from '../../../../../src/features/events/utils/formatEventDetails';

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

test.each([
  ['Development', 0, 'Development · Just now'],
  ['Development', 1, 'Development · 1 min ago'],
  ['Development', 12, 'Development · 12 min ago'],
  ['Development', 60 * 48, 'Development · 2 days ago'],
  [undefined, 0, 'Just now'],
  [undefined, 5, '5 min ago'],
])('environment %s, %s minutes ago', (environment, minutes, text) => {
  expect(formatEventDetails({ environment, receivedAt: minutesAgo(minutes) })).toBe(text);
});
