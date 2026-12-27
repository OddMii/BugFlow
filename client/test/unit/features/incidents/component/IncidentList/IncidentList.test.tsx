import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, test } from 'vitest';
import IncidentList from '../../../../../../src/features/incidents/component/IncidentList/IncidentList';
import type { NumberedIncident } from '../../../../../../src/features/incidents/utils/getProjectIncidents';

const manual: NumberedIncident = {
  id: 'incident-001', projectId: 'project-001', number: 1, code: 'BUG-001',
  title: 'Checkout fails', description: 'Broken', category: 'Functional', severity: 'High',
  status: 'open', source: 'manual', environmentId: 'prod',
  createdAt: '2025-01-10T09:20:00Z', updatedAt: '2025-01-10T09:20:00Z',
};

const automatic: NumberedIncident = {
  ...manual,
  source: 'automatic',
  occurrenceCount: 48,
  firstSeenAt: '2025-01-10T09:20:00Z',
  lastSeenAt: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
};

const renderRow = (incident: NumberedIncident) =>
  render(
    <MemoryRouter>
      <IncidentList
        incidents={[incident]}
        environments={[{ id: 'prod', name: 'Production' }]}
        onEdit={() => {}}
        onStatusChange={() => {}}
        onDelete={() => {}}
      />
    </MemoryRouter>,
  );

test('shows the severity once, with the category and environment', () => {
  renderRow(manual);

  expect(screen.getByText('Production · Functional')).toBeInTheDocument();
  expect(screen.getAllByText('High')).toHaveLength(1);
  expect(screen.getByText('open')).toBeInTheDocument();
});

test('marks a manual report and shows its creation date without occurrences', () => {
  renderRow(manual);

  expect(screen.getByText('Manual')).toBeInTheDocument();
  expect(screen.queryByText('Automatic')).not.toBeInTheDocument();
  expect(screen.queryByText(/occurrence/)).not.toBeInTheDocument();
  expect(screen.getByText(/^Created /)).toBeInTheDocument();
});

test('shows the update date of an edited manual report', () => {
  renderRow({ ...manual, updatedAt: '2025-02-10T09:20:00Z' });

  expect(screen.getByText(/^Updated /)).toBeInTheDocument();
});

test('marks an automatic incident and shows its occurrences and last seen time', () => {
  renderRow(automatic);

  expect(screen.getByText('Automatic')).toBeInTheDocument();
  expect(screen.queryByText('Manual')).not.toBeInTheDocument();
  expect(screen.getByText('48 occurrences')).toBeInTheDocument();
  expect(screen.getByText('Last seen 2 minutes ago')).toBeInTheDocument();
  expect(screen.queryByText(/^(Created|Updated) /)).not.toBeInTheDocument();
});

test('writes one occurrence in the singular', () => {
  renderRow({ ...automatic, occurrenceCount: 1 });

  expect(screen.getByText('1 occurrence')).toBeInTheDocument();
});

test('an automatic incident without occurrence data counts as one, last seen when it was created', () => {
  const createdAt = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString();
  renderRow({ ...manual, source: 'automatic', createdAt, updatedAt: createdAt });

  expect(screen.getByText('1 occurrence')).toBeInTheDocument();
  expect(screen.getByText('Last seen 3 hours ago')).toBeInTheDocument();
});
