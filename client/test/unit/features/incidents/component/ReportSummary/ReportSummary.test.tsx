import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import ReportSummary from '../../../../../../src/features/incidents/component/ReportSummary/ReportSummary';
import type { Incident } from '../../../../../../src/features/incidents/types/incident.types';

// Dates without "Z" are local time, so the tests pass in every time zone.
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-26T12:00:00'));
});
afterEach(() => vi.useRealTimers());

const incident: Incident = {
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
  updatedAt: '2026-12-26T10:00:00',
};

const cardText = (label: string) => screen.getByText(label).parentElement?.textContent;

test('shows when the incident was reported and how long ago it was updated', () => {
  render(<ReportSummary incident={incident} />);

  expect(cardText('Reported At')).toBe('Reported AtDec 24, 3:05 PM');
  expect(cardText('Last Updated')).toBe('Last Updated2 hours ago');
});

test('shows the year of a report from another year', () => {
  render(<ReportSummary incident={{ ...incident, createdAt: '2025-12-24T15:05:00' }} />);

  expect(cardText('Reported At')).toBe('Reported AtDec 24, 2025, 3:05 PM');
});

test('the Last Updated time moves on while the page stays open', () => {
  render(<ReportSummary incident={{ ...incident, updatedAt: '2026-12-26T11:58:00' }} />);

  act(() => {
    vi.advanceTimersByTime(60_000);
  });

  expect(cardText('Last Updated')).toBe('Last Updated3 min ago');
});

test('has no icons', () => {
  const { container } = render(<ReportSummary incident={incident} />);

  expect(container.querySelector('svg, img')).toBeNull();
});
