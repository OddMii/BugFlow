import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import ActivityHistory from '../../../../../../src/features/incidents/component/ActivityHistory/ActivityHistory';
import { changeIncidentStatus } from '../../../../../../src/features/incidents/utils/changeIncidentStatus';
import type { Incident, IncidentStatus } from '../../../../../../src/features/incidents/types/incident.types';

const created: Incident = {
  id: 'incident-1',
  projectId: 'project-001',
  number: 1,
  title: 'Bug',
  description: 'Broken',
  category: 'Backend',
  severity: 'Low',
  status: 'open',
  environmentId: null,
  source: 'manual',
  createdAt: '2026-12-01T08:00:00Z',
  updatedAt: '2026-12-01T08:00:00Z',
};

const apply = (statuses: IncidentStatus[]) =>
  statuses.reduce(
    (incident, status, index) => changeIncidentStatus(incident, status, new Date(Date.UTC(2026, 11, index + 2)), `Note ${index}`),
    created,
  );

const titles = () => screen.getAllByRole('heading', { level: 4 }).map((heading) => heading.textContent);

test('shows only the creation of a new incident', () => {
  render(<ActivityHistory incident={created} />);

  expect(screen.getByText('1 event')).toBeInTheDocument();
  expect(titles()).toEqual(['Incident created']);
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});

test('lists the changes newest first, with transitions and resolve notes', () => {
  render(<ActivityHistory incident={apply(['investigating', 'resolved', 'open'])} />);
  userEvent.click(screen.getByRole('button', { name: 'Show more' }));

  expect(titles()).toEqual(['Incident reopened', 'Incident resolved', 'Investigation started', 'Incident created']);
  const items = screen.getAllByRole('listitem');
  expect(within(items[0]).getByText('Resolved → Open')).toBeInTheDocument();
  expect(within(items[1]).getByText('Investigating → Resolved')).toBeInTheDocument();
  expect(within(items[1]).getByText('Note 1')).toBeInTheDocument();
  expect(screen.queryByText('Note 0')).not.toBeInTheDocument();
});

test('offers no toggle for exactly 3 events', () => {
  render(<ActivityHistory incident={apply(['investigating', 'open'])} />);

  expect(screen.getAllByRole('listitem')).toHaveLength(3);
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});

test('shows the 3 latest events and the rest on demand', () => {
  render(<ActivityHistory incident={apply(['investigating', 'open', 'investigating'])} />);

  expect(screen.getAllByRole('listitem')).toHaveLength(3);
  expect(screen.getByText('Showing 3 of 4 events')).toBeInTheDocument();
  expect(titles()).not.toContain('Incident created');

  userEvent.click(screen.getByRole('button', { name: 'Show more' }));
  expect(screen.getAllByRole('listitem')).toHaveLength(4);
  expect(titles()).toContain('Incident created');

  userEvent.click(screen.getByRole('button', { name: 'Show less' }));
  expect(screen.getAllByRole('listitem')).toHaveLength(3);
});

test('keeps a resolve note after the incident is reopened', () => {
  render(<ActivityHistory incident={apply(['resolved', 'open'])} />);

  expect(screen.getByText('Note 0')).toBeInTheDocument();
});

test('shows the note of a resolution saved before the history kept notes', () => {
  const incident: Incident = {
    ...created,
    status: 'resolved',
    resolutionNote: 'Old note',
    statusHistory: [{ id: 'history-001', previousStatus: 'open', newStatus: 'resolved', changedAt: '2026-12-02T08:00:00Z' }],
  };
  render(<ActivityHistory incident={incident} />);

  expect(screen.getByText('Old note')).toBeInTheDocument();
});
