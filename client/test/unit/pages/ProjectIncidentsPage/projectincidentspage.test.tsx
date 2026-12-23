import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { expect, test } from 'vitest';
import App from '../../../../src/App';
import { installFakeApi, seedIncidents } from '../../../fakeApi';
import { createQueryWrapper } from '../../../queryWrapper';

// Renders the app at a path, with the (fake) server behind it. Tests wait for what they need with findBy.
const renderAt = async (path: string, api = installFakeApi()) => {
  const QueryWrapper = createQueryWrapper();
  render(
    <QueryWrapper>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </QueryWrapper>,
  );
  await waitFor(() => expect(screen.queryByText('Loading…')).not.toBeInTheDocument());
  return api;
};

const openForm = () => userEvent.click(screen.getByRole('button', { name: 'Report Bug +' }));

test('the Incidents tab sits between Overview and Integration and opens the incidents page', async () => {
  await renderAt('/project-001');

  const tabs = screen.getByRole('navigation', { name: 'Project sections' });
  expect(Array.from(tabs.querySelectorAll('a'), (link) => link.textContent)).toEqual([
    'Overview', 'Incidents', 'Integration', 'Settings',
  ]);
  userEvent.click(screen.getByRole('link', { name: 'Incidents' }));

  expect(await screen.findByRole('heading', { name: 'Incidents' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Incidents' })).toHaveAttribute('aria-current', 'page');
});

test('Report Bug opens the side form', async () => {
  await renderAt('/project-001/incidents');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

  openForm();

  const dialog = screen.getByRole('dialog', { name: 'Report Bug' });
  expect(dialog).toContainElement(screen.getByRole('textbox', { name: 'Bug title *' }));
});

test('the form closes with the close button, Escape and a click outside, but not inside', async () => {
  await renderAt('/project-001/incidents');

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

test('an unknown project id shows the not found message', async () => {
  await renderAt('/nope/incidents');

  expect(await screen.findByText(/Project not found/)).toBeInTheDocument();
});

const report = (title: string) => {
  openForm();
  userEvent.type(screen.getByRole('textbox', { name: 'Bug title *' }), title);
  userEvent.type(screen.getByRole('textbox', { name: 'Description *' }), 'It does nothing.');
  userEvent.type(screen.getByRole('textbox', { name: 'Expected behavior' }), 'The order is sent.');
  userEvent.click(screen.getByRole('button', { name: 'Submit report' }));
};

test('a submitted report is sent to the server, listed first with the next code and opens its details', async () => {
  const api = await renderAt('/project-001/incidents');
  expect(await screen.findByText('Showing 2 incidents')).toBeInTheDocument();

  report('Checkout is broken');

  expect(await screen.findByText('Showing 3 incidents')).toBeInTheDocument();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  const sent = api.requests.find((request) => request.method === 'POST');
  expect(sent?.path).toBe('/api/incidents');
  expect(sent?.body).toMatchObject({ projectId: 'project-001', title: 'Checkout is broken', expectedBehavior: 'The order is sent.' });
  expect(sent?.body).not.toHaveProperty('status');
  const link = screen.getByRole('link', { name: /Checkout is broken/ });
  expect(link).toHaveTextContent('BUG-003');
  expect(link).toHaveTextContent('Created just now');
  expect(screen.getByRole('alertdialog', { name: 'The bug "Checkout is broken" has been created successfully' })).toBeInTheDocument();
  userEvent.click(screen.getByRole('button', { name: 'Confirm' }));
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(link.getAttribute('href')).toMatch(/^\/project-001\/incidents\/incident-new-\d+$/);

  userEvent.click(link);

  expect(await screen.findByRole('heading', { name: 'Checkout is broken' })).toBeInTheDocument();
  expect(screen.getByText('BUG-003')).toHaveAttribute('aria-current', 'page');
  expect(screen.getByText('Medium severity')).toBeInTheDocument();
  expect(screen.getByText('It does nothing.')).toBeInTheDocument();
  expect(screen.getByText('Development')).toBeInTheDocument();
  expect(screen.getByText('The order is sent.')).toBeInTheDocument();
  expect(screen.queryByText('Actual behavior')).not.toBeInTheDocument();

  userEvent.click(within(screen.getByRole('navigation', { name: 'Breadcrumb' })).getByRole('link', { name: 'ShopSphere' }));
  userEvent.click(await screen.findByRole('link', { name: 'Incidents' }));
  expect(await screen.findByText('Showing 3 incidents')).toBeInTheDocument();
});

test('when the server refuses a report, the reason is shown and the form keeps the input', async () => {
  const api = await renderAt('/project-001/incidents');
  await screen.findByText('Showing 2 incidents');
  api.failNextChange(400, 'Invalid request data');

  report('Checkout is broken');

  const alert = await screen.findByRole('alertdialog');
  expect(alert).toHaveTextContent('Invalid request data');
  userEvent.click(within(alert).getByRole('button', { name: 'Close' }));
  expect(screen.getByRole('textbox', { name: 'Bug title *' })).toHaveValue('Checkout is broken');
  expect(screen.queryByText('Showing 3 incidents')).not.toBeInTheDocument();
});

test('a project without incidents says so', async () => {
  await renderAt('/project-003/incidents');

  expect(await screen.findByText('No incidents yet.')).toBeInTheDocument();
});

test('an unknown incident, or one of another project, is not found', async () => {
  await renderAt('/project-001/incidents/incident-003');

  expect(await screen.findByText('Incident not found.')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'ShopSphere' })).toHaveAttribute('href', '/project-001');
});

test('a report without reproduction details and environment shows no reproduction card', async () => {
  await renderAt('/project-001/incidents/incident-002');

  expect(await screen.findByText('Unknown / Not specified')).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Reproduction details' })).not.toBeInTheDocument();
});

test('an edited incident shows when it was updated', async () => {
  const incident = {
    ...seedIncidents()[0], title: 'Old bug', createdAt: '2020-01-01T00:00:00Z', updatedAt: new Date().toISOString(),
  };

  await renderAt('/project-001/incidents', installFakeApi({ incidents: [incident] }));

  expect(await screen.findByRole('link', { name: /Old bug/ })).toHaveTextContent('Updated just now');
});
