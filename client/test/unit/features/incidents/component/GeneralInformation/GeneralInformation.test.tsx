import { render, screen, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import GeneralInformation from '../../../../../../src/features/incidents/component/GeneralInformation/GeneralInformation';

test('shows the category, environment, report time and source', () => {
  render(<GeneralInformation category="Backend" environmentName="Production" source="manual" createdAt={new Date().toISOString()} />);
  const card = within(screen.getByRole('region', { name: 'General information' }));

  expect(card.getAllByRole('term').map((term) => term.textContent)).toEqual(['Category', 'Environment', 'Reported', 'Source']);
  expect(card.getByText('Backend')).toBeInTheDocument();
  expect(card.getByText('Production')).toBeInTheDocument();
  expect(card.getByText('Manual report')).toBeInTheDocument();
});

test('says when the environment is unknown', () => {
  render(<GeneralInformation category="Backend" source="manual" createdAt={new Date().toISOString()} />);

  expect(screen.getByText('Unknown / Not specified')).toBeInTheDocument();
});

test('shows that an automatic incident came from an automatic report', () => {
  render(<GeneralInformation category="Backend" source="automatic" createdAt={new Date().toISOString()} />);

  expect(screen.getByText('Automatic report')).toBeInTheDocument();
  expect(screen.queryByText('Manual report')).not.toBeInTheDocument();
});
