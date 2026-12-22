import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, test } from 'vitest';
import IncidentList from '../../../../../../src/features/incidents/component/IncidentList/IncidentList';

test('shows the severity once, first in the category line', () => {
  render(
    <MemoryRouter>
      <IncidentList
        incidents={[
          {
            id: 'incident-001', projectId: 'project-001', number: 1, code: 'BUG-001',
            title: 'Checkout fails', description: 'Broken', category: 'Functional', severity: 'High',
            status: 'open', source: 'manual', environmentId: 'prod',
            createdAt: '2026-12-11T09:20:00Z', updatedAt: '2026-12-11T09:20:00Z',
          },
        ]}
        environments={[{ id: 'prod', name: 'Production' }]}
        onEdit={() => {}}
        onStatusChange={() => {}}
        onDelete={() => {}}
      />
    </MemoryRouter>,
  );

  expect(screen.getByRole('link').textContent).toMatch(/^BUG-001Checkout failsHigh · Functional · Production · Manual/);
  expect(screen.getAllByText('High')).toHaveLength(1);
  expect(screen.getByText('open')).toBeInTheDocument();
});
