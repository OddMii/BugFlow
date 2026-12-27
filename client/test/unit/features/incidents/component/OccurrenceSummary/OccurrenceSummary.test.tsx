import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import OccurrenceSummary from '../../../../../../src/features/incidents/component/OccurrenceSummary/OccurrenceSummary';
import type { Incident } from '../../../../../../src/features/incidents/types/incident.types';

// Dates without "Z" are local time, so the tests pass in every time zone.
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-26T12:00:00'));
});
afterEach(() => vi.useRealTimers());

const manual: Incident = {
  id: 'incident-1',
  projectId: 'project-1',
  number: 1,
  title: 'Database connection failed',
  description: 'The database refused the connection.',
  category: 'Backend',
  severity: 'High',
  status: 'open',
  environmentId: null,
  source: 'manual',
  createdAt: '2026-12-24T15:05:00',
  updatedAt: '2026-12-25T10:00:00',
};

const automatic: Incident = {
  ...manual,
  source: 'automatic',
  occurrenceCount: 48,
  firstSeenAt: '2026-12-21T09:30:00',
  lastSeenAt: '2026-12-26T11:58:00',
};

const cardText = (label: string) => screen.getByText(label).parentElement?.textContent;

test('shows the count and when an automatic incident was first and last seen', () => {
  render(<OccurrenceSummary incident={automatic} />);

  expect(cardText('Occurrences')).toBe('Occurrences48Total occurrences');
  expect(cardText('First Seen')).toBe('First Seen9:30 AMDec 21, 2026');
  expect(cardText('Last Seen')).toBe('Last Seen2 min agoDec 26, 2026');
});

test('the Last Seen time moves on while the page stays open', () => {
  render(<OccurrenceSummary incident={automatic} />);

  act(() => {
    vi.advanceTimersByTime(60_000);
  });

  expect(cardText('Last Seen')).toBe('Last Seen3 min agoDec 26, 2026');
});

test('has no icons', () => {
  const { container } = render(<OccurrenceSummary incident={automatic} />);

  expect(container.querySelector('svg, img')).toBeNull();
});

test('without occurrence data it shows one occurrence at the creation time', () => {
  render(<OccurrenceSummary incident={{ ...manual, source: 'automatic' }} />);

  expect(cardText('Occurrences')).toBe('Occurrences1Total occurrences');
  expect(cardText('First Seen')).toBe('First Seen3:05 PMDec 24, 2026');
  expect(cardText('Last Seen')).toBe('Last Seen1 day agoDec 24, 2026');
});
