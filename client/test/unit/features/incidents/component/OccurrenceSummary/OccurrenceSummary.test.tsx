import { render, screen } from '@testing-library/react';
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

test('shows the count and the first and last dates of an automatic incident', () => {
  render(<OccurrenceSummary incident={automatic} />);

  expect(cardText('Occurrences')).toBe('Occurrences48');
  expect(cardText('First Seen')).toBe('First SeenDec 2109:30 AM');
  expect(cardText('Last Seen')).toBe('Last Seen2 minutes agoDec 26');
});

test('a manual incident counts as one occurrence at its creation, not at its last edit', () => {
  render(<OccurrenceSummary incident={manual} />);

  expect(cardText('Occurrences')).toBe('Occurrences1');
  expect(cardText('First Seen')).toBe('First SeenDec 2403:05 PM');
  expect(cardText('Last Seen')).toBe('Last Seen1 day agoDec 24');
});

test('shows the year of a date from another year', () => {
  render(<OccurrenceSummary incident={{ ...automatic, firstSeenAt: '2025-12-21T09:30:00' }} />);

  expect(screen.getByText('Dec 21, 2025')).toBeInTheDocument();
});

test('has no icons', () => {
  const { container } = render(<OccurrenceSummary incident={automatic} />);

  expect(container.querySelector('svg, img')).toBeNull();
});
