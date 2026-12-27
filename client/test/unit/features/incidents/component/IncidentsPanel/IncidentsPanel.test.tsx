import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, test } from 'vitest';
import { createQueryWrapper } from '../../../../../queryWrapper';
import { installFakeApi } from '../../../../../fakeApi';
import type { Incident } from '../../../../../../src/features/incidents/types/incident.types';
import IncidentsPanel from '../../../../../../src/features/incidents/component/IncidentsPanel/IncidentsPanel';

const base: Omit<Incident, 'id' | 'number' | 'title' | 'status' | 'severity' | 'environmentId'> = {
  projectId: 'p', description: 'Broken.', category: 'Logic', source: 'manual',
  createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z',
};

let api: ReturnType<typeof installFakeApi>;

beforeEach(() => {
  api = installFakeApi({
    projects: [],
    incidents: [
    { ...base, id: 'a', number: 1, title: 'Checkout fails', severity: 'High', status: 'open', environmentId: 'prod' },
    { ...base, id: 'b', number: 2, title: 'Slow search', category: 'Performance', severity: 'Low', status: 'resolved', environmentId: null },
    { ...base, id: 'c', number: 3, title: 'Login loop', severity: 'High', status: 'investigating', environmentId: 'prod' },
    { ...base, id: 'd', number: 1, projectId: 'other', title: 'Elsewhere', severity: 'High', status: 'open', environmentId: null },
  ],
  });
});

// Renders the panel and waits until the (fake) server has sent the incidents.
const renderPanel = async (projectId = 'p') => {
  const QueryWrapper = createQueryWrapper();
  render(
    <QueryWrapper>
    <MemoryRouter>
      <IncidentsPanel projectId={projectId} environments={[{ id: 'prod', name: 'Production' }]} />
    </MemoryRouter>
    </QueryWrapper>,
  );
  await waitFor(() => expect(screen.queryByText('Loading…')).not.toBeInTheDocument());
};

const titles = () => screen.queryAllByRole('listitem').map((item) => item.textContent?.match(/Checkout fails|Slow search|Login loop/)?.[0]);
const counts = () => screen.getAllByRole('definition').map((item) => item.textContent);
const choose = (button: string, option: string) => {
  userEvent.click(screen.getByRole('button', { name: new RegExp(`^${button}`) }));
  userEvent.click(within(screen.getByRole('listbox')).getByRole('option', { name: option }));
};
const search = () => screen.getByRole('searchbox', { name: 'Search incidents' });

test('counts the total and each status of this project, regardless of filters', async () => {
  await renderPanel();
  expect(screen.getAllByRole('term').map((item) => item.textContent)).toEqual(['Total', 'Open', 'Investigating', 'Resolved']);
  expect(counts()).toEqual(['3', '1', '1', '1']);

  userEvent.type(search(), 'login');

  expect(counts()).toEqual(['3', '1', '1', '1']);
});

test('a project without incidents shows zeros', async () => {
  await renderPanel('empty');

  expect(counts()).toEqual(['0', '0', '0', '0']);
  expect(screen.getByText('No incidents yet.')).toBeInTheDocument();
});

test('searches by name and filters by status, severity and environment', async () => {
  await renderPanel();

  userEvent.type(search(), 'LOG');
  expect(titles()).toEqual(['Login loop']);
  userEvent.clear(search());

  choose('Status', 'Resolved');
  expect(titles()).toEqual(['Slow search']);
  choose('Status', 'All statuses');

  choose('Severity', 'High');
  choose('Environment', 'Production');
  expect(titles()).toHaveLength(2);
  expect(screen.getByRole('button', { name: 'Environment: Production' })).toBeInTheDocument();
  expect(screen.getByText('Showing 2 incidents')).toBeInTheDocument();
});

test('filters by category, and Clear filters resets it', async () => {
  await renderPanel();

  choose('Category', 'Performance');
  expect(titles()).toEqual(['Slow search']);

  choose('Category: Performance', 'Security');
  userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));

  expect(titles()).toHaveLength(3);
  expect(screen.getByRole('button', { name: 'Category' })).toBeInTheDocument();
});

test('sorts the list', async () => {
  await renderPanel();

  choose('Sort by', 'Lowest severity');
  expect(titles()).toEqual(['Slow search', 'Checkout fails', 'Login loop']);

  choose('Sort by: Lowest severity', 'Highest severity');
  expect(titles()).toEqual(['Checkout fails', 'Login loop', 'Slow search']);
});

test('no match offers to clear the filters', async () => {
  await renderPanel();
  choose('Severity', 'Critical');
  expect(screen.getByRole('status')).toHaveTextContent('No incidents found');

  userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));

  expect(titles()).toHaveLength(3);
  expect(screen.getByRole('button', { name: 'Severity' })).toBeInTheDocument();
});

test('shows a loading state first, without counts or an empty message', async () => {
  const rendered = renderPanel();

  expect(screen.getByRole('status')).toHaveTextContent('Loading…');
  expect(screen.queryAllByRole('definition')).toHaveLength(0);
  expect(screen.queryByText('No incidents yet.')).not.toBeInTheDocument();

  await rendered;
  expect(titles()).toHaveLength(3);
});

test('a failed load shows the error, and Try again loads the incidents', async () => {
  api.setOffline(true);
  await renderPanel();
  expect(screen.getByRole('alert')).toHaveTextContent('Cannot reach the server');
  expect(screen.queryByText('No incidents yet.')).not.toBeInTheDocument();

  api.setOffline(false);
  userEvent.click(screen.getByRole('button', { name: 'Try again' }));

  await waitFor(() => expect(titles()).toHaveLength(3));
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('a status change that failed keeps the old status, and Try again saves it', async () => {
  await renderPanel();
  api.failNextChange(500, 'Something went wrong');

  userEvent.click(screen.getByRole('button', { name: 'Actions for BUG-001' }));
  userEvent.click(screen.getByRole('menuitem', { name: 'Start investigation' }));

  const dialog = await screen.findByRole('alertdialog');
  expect(dialog).toHaveTextContent('Something went wrong');
  expect(counts()).toEqual(['3', '1', '1', '1']);

  userEvent.click(within(dialog).getByRole('button', { name: 'Try again' }));

  await waitFor(() => expect(counts()).toEqual(['3', '0', '2', '1']));
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
});
