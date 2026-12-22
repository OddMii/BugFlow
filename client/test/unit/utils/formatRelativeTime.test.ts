import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { formatRelativeTime } from '../../../src/utils/formatRelativeTime';

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-06-01T12:00:00Z'));
});
afterEach(() => vi.useRealTimers());

test('says "just now" for under a minute', () => {
  expect(formatRelativeTime('2026-06-01T11:59:30Z')).toBe('just now');
});

test('says "just now" for a time right now', () => {
  expect(formatRelativeTime('2026-06-01T12:00:00Z')).toBe('just now');
});

test('rounds down to whole units with a suffix', () => {
  expect(formatRelativeTime('2026-06-01T11:58:30Z')).toBe('1 minute ago');
  expect(formatRelativeTime('2026-06-01T09:00:00Z')).toBe('3 hours ago');
  expect(formatRelativeTime('2026-05-30T12:00:00Z')).toBe('2 days ago');
});
