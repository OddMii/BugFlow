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

test('shows who did each action, with an icon for it', () => {
  const incident: Incident = {
    ...created,
    source: 'automatic',
    statusHistory: [
      { id: 'a', previousStatus: 'open', newStatus: 'resolved', changedAt: '2026-12-02T08:00:00Z' },
      { id: 'b', previousStatus: 'resolved', newStatus: 'open', changedAt: '2026-12-03T08:00:00Z', triggeredBy: 'system' },
    ],
  };
  render(<ActivityHistory incident={incident} />);

  const items = screen.getAllByRole('listitem');
  expect(items.map((item) => within(item).getByText(/^By /).textContent)).toEqual(['By System', 'By User', 'By System']);
  expect(items.map((item) => item.querySelector('svg')?.getAttribute('data-icon'))).toEqual(['RefreshCw', 'CircleCheck', 'Zap']);
});

test('shows the icons of the actions a user takes', () => {
  render(<ActivityHistory incident={apply(['investigating', 'resolved', 'open'])} />);
  userEvent.click(screen.getByRole('button', { name: 'Show more' }));

  const icons = screen.getAllByRole('listitem').map((item) => item.querySelector('svg')?.getAttribute('data-icon'));
  expect(icons).toEqual(['RotateCcw', 'CircleCheck', 'Search', 'User']);
});

test('shows when and why the incident was reopened, by the user or by the system', () => {
  const incident: Incident = {
    ...created,
    source: 'automatic',
    statusHistory: [
      { id: 'a', previousStatus: 'open', newStatus: 'resolved', changedAt: '2026-12-02T08:00:00Z', triggeredBy: 'user' },
      { id: 'b', previousStatus: 'resolved', newStatus: 'open', changedAt: '2026-12-03T08:00:00Z', triggeredBy: 'user' },
      { id: 'c', previousStatus: 'open', newStatus: 'resolved', changedAt: '2026-12-04T08:00:00Z', triggeredBy: 'user' },
      { id: 'd', previousStatus: 'resolved', newStatus: 'open', changedAt: '2026-12-05T08:00:00Z', triggeredBy: 'system', note: 'A new matching error was received.' },
    ],
  };
  render(<ActivityHistory incident={incident} />);
  userEvent.click(screen.getByRole('button', { name: 'Show more' }));

  const [automatic, , manual] = screen.getAllByRole('listitem');
  expect(within(automatic).getByText('Incident reopened')).toBeInTheDocument();
  expect(within(automatic).getByText('By System')).toBeInTheDocument();
  expect(within(automatic).getByText('A new matching error was received.')).toBeInTheDocument();
  expect(automatic.querySelector('time')).toHaveAttribute('dateTime', '2026-12-05T08:00:00Z');
  expect(within(manual).getByText('Incident reopened')).toBeInTheDocument();
  expect(within(manual).getByText('By User')).toBeInTheDocument();
  expect(manual.querySelector('time')).toHaveAttribute('dateTime', '2026-12-03T08:00:00Z');
});

test('shows that the system created an automatic incident', () => {
  render(<ActivityHistory incident={{ ...created, source: 'automatic' }} />);

  const [item] = screen.getAllByRole('listitem');
  expect(titles()).toEqual(['Incident created']);
  expect(within(item).getByText('By System')).toBeInTheDocument();
  expect(item.querySelector('time')).toHaveAttribute('dateTime', created.createdAt);
});

test('keeps the note of every resolution on its own entry', () => {
  render(<ActivityHistory incident={apply(['resolved', 'open', 'resolved'])} />);
  userEvent.click(screen.getByRole('button', { name: 'Show more' }));

  const [latest, , earlier] = screen.getAllByRole('listitem');
  expect(within(latest).getByText('Note 2')).toBeInTheDocument();
  expect(within(earlier).getByText('Note 0')).toBeInTheDocument();
});
