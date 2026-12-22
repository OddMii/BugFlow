import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, test } from 'vitest';
import IncidentNotFound from '../../../../../../src/features/incidents/component/IncidentNotFound/IncidentNotFound';

test('says the incident is missing and links to the incidents of the project', () => {
  render(<MemoryRouter><IncidentNotFound projectId="p1" /></MemoryRouter>);

  expect(screen.getByText(/Incident not found\./)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Back to incidents' })).toHaveAttribute('href', '/p1/incidents');
});
