import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { expect, test } from 'vitest';
import App from '../../../../src/App';

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );

const openForm = () => userEvent.click(screen.getByRole('button', { name: 'Report Bug +' }));

test('the Incidents tab sits between Overview and Settings and opens the incidents page', () => {
  renderAt('/project-001');

  const tabs = screen.getByRole('navigation', { name: 'Project sections' });
  expect(Array.from(tabs.querySelectorAll('a'), (link) => link.textContent)).toEqual([
    'Overview', 'Incidents', 'Settings',
  ]);
  userEvent.click(screen.getByRole('link', { name: 'Incidents' }));

  expect(screen.getByRole('heading', { name: 'Incidents' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Incidents' })).toHaveAttribute('aria-current', 'page');
});

test('Report Bug opens the side form', () => {
  renderAt('/project-001/incidents');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

  openForm();

  const dialog = screen.getByRole('dialog', { name: 'Report Bug' });
  expect(dialog).toContainElement(screen.getByRole('textbox', { name: 'Bug title *' }));
});

test('the form closes with the close button, Escape and a click outside, but not inside', () => {
  renderAt('/project-001/incidents');

  openForm();
  userEvent.click(screen.getByRole('button', { name: 'Close' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

  openForm();
  userEvent.keyboard('{esc}');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

  openForm();
  userEvent.click(screen.getByRole('dialog'));
  const overlay = screen.getByRole('dialog').parentElement;
  expect(overlay).not.toBeNull();
  if (overlay) userEvent.click(overlay);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('an unknown project id shows the not found message', () => {
  renderAt('/nope/incidents');

  expect(screen.getByText(/Project not found/)).toBeInTheDocument();
});

const report = (title: string) => {
  openForm();
  userEvent.type(screen.getByRole('textbox', { name: 'Bug title *' }), title);
  userEvent.type(screen.getByRole('textbox', { name: 'Description *' }), 'It does nothing.');
  userEvent.type(screen.getByRole('textbox', { name: 'Expected behavior' }), 'The order is sent.');
  userEvent.click(screen.getByRole('button', { name: 'Submit report' }));
};

test('a submitted report is listed first with the next code and opens its details', () => {
  renderAt('/project-001/incidents');
  expect(screen.getByText('Showing 2 incidents')).toBeInTheDocument();

  report('Checkout is broken');

  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.getByText('Showing 3 incidents')).toBeInTheDocument();
  const link = screen.getByRole('link', { name: /Checkout is broken/ });
  expect(link).toHaveTextContent('BUG-003');
  expect(link).toHaveTextContent('Created just now');
  expect(screen.getByRole('alertdialog', { name: 'The bug "Checkout is broken" has been created successfully' })).toBeInTheDocument();
  userEvent.click(screen.getByRole('button', { name: 'Confirm' }));
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(link.getAttribute('href')).toMatch(/^\/project-001\/incidents\/incident-\d+$/);

  userEvent.click(link);

  expect(screen.getByRole('heading', { name: 'Checkout is broken' })).toBeInTheDocument();
  expect(screen.getByText('BUG-003')).toHaveAttribute('aria-current', 'page');
  expect(screen.getByText('Medium severity')).toBeInTheDocument();
  expect(screen.getByText('It does nothing.')).toBeInTheDocument();
  expect(screen.getByText('Development')).toBeInTheDocument();
  expect(screen.getByText('The order is sent.')).toBeInTheDocument();
  expect(screen.queryByText('Actual behavior')).not.toBeInTheDocument();

  userEvent.click(within(screen.getByRole('navigation', { name: 'Breadcrumb' })).getByRole('link', { name: 'ShopSphere' }));
  userEvent.click(screen.getByRole('link', { name: 'Incidents' }));
  expect(screen.getByText('Showing 3 incidents')).toBeInTheDocument();
});

test('a project without incidents says so', () => {
  renderAt('/project-003/incidents');

  expect(screen.getByText('No incidents yet.')).toBeInTheDocument();
});

test('an unknown incident, or one of another project, is not found', () => {
  renderAt('/project-001/incidents/incident-003');

  expect(screen.getByText('Incident not found.')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'ShopSphere' })).toHaveAttribute('href', '/project-001');
});

test('a report without reproduction details and environment shows no reproduction card', () => {
  renderAt('/project-001/incidents/incident-002');

  expect(screen.getByText('Unknown / Not specified')).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Reproduction details' })).not.toBeInTheDocument();
});

test('an edited incident shows when it was updated', () => {
  const incident = {
    id: 'incident-edited', projectId: 'project-001', title: 'Old bug', description: 'Broken.',
    category: 'Logic', severity: 'Low', status: 'open', source: 'manual', environmentId: null,
    createdAt: '2020-01-01T00:00:00Z', updatedAt: new Date().toISOString(),
  };
  window.localStorage.setItem('bugflow.incidents', JSON.stringify([incident]));

  renderAt('/project-001/incidents');

  expect(screen.getByRole('link', { name: /Old bug/ })).toHaveTextContent('Updated just now');
});
