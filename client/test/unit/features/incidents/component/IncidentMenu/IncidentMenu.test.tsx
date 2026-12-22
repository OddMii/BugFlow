import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, test } from 'vitest';
import { createQueryWrapper } from '../../../../../queryWrapper';
import { installFakeApi } from '../../../../../fakeApi';
import type { Incident } from '../../../../../../src/features/incidents/types/incident.types';
import IncidentsPanel from '../../../../../../src/features/incidents/component/IncidentsPanel/IncidentsPanel';

const base: Omit<Incident, 'id' | 'number' | 'title' | 'status'> = {
  projectId: 'p', description: 'Something is broken.', category: 'Logic', severity: 'High', source: 'manual',
  environmentId: null, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z',
};

let api: ReturnType<typeof installFakeApi>;

beforeEach(() => {
  api = installFakeApi({
    projects: [],
    incidents: [
    { ...base, id: 'a', number: 1, title: 'Checkout fails', status: 'open' },
    { ...base, id: 'b', number: 2, title: 'Slow search', status: 'resolved' },
  ],
  });
});

// Renders the panel and waits until the (fake) server has sent the incidents.
const renderPanel = async () => {
  const QueryWrapper = createQueryWrapper();
  render(
    <QueryWrapper>
    <MemoryRouter>
      <IncidentsPanel projectId="p" environments={[{ id: 'prod', name: 'Production' }]} />
    </MemoryRouter>
    </QueryWrapper>,
  );
  await screen.findByRole('link', { name: /Checkout fails/ });
};

const openMenu = (code = 'BUG-001') => userEvent.click(screen.getByRole('button', { name: `Actions for ${code}` }));
const items = () => screen.getAllByRole('menuitem').map((item) => item.textContent);
const pick = (name: string) => userEvent.click(screen.getByRole('menuitem', { name }));
const row = (title: string) => within(screen.getByRole('link', { name: new RegExp(title) }));

test('offers the actions of an open incident, and links to its details', async () => {
  await renderPanel();
  openMenu();

  expect(items()).toEqual(['View details', 'Edit incident', 'Start investigation', 'Mark as resolved', 'Delete incident']);
  expect(screen.getByRole('menuitem', { name: 'View details' })).toHaveAttribute('href', '/p/incidents/a');
  expect(row('Checkout fails').getByText(/Unknown environment/)).toBeInTheDocument();
});

test('a resolved incident can only be viewed or deleted', async () => {
  await renderPanel();
  openMenu('BUG-002');

  expect(items()).toEqual(['View details', 'Delete incident']);
});

test('Escape and a click outside close the menu', async () => {
  await renderPanel();

  openMenu();
  userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();

  openMenu();
  userEvent.click(document.body);
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();
});

test('switches between open and investigating', async () => {
  await renderPanel();

  openMenu();
  pick('Start investigation');
  expect(await within(await screen.findByRole('link', { name: /Checkout fails/ })).findByText('investigating')).toBeInTheDocument();

  openMenu();
  pick('Mark as open');
  expect(await within(await screen.findByRole('link', { name: /Checkout fails/ })).findByText('open')).toBeInTheDocument();
});

test('resolves with a note, or not at all when cancelled', async () => {
  await renderPanel();

  openMenu();
  pick('Mark as resolved');
  userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(row('Checkout fails').getByText('open')).toBeInTheDocument();

  openMenu();
  pick('Mark as resolved');
  userEvent.type(screen.getByLabelText('Resolution note (optional)'), 'Fixed the endpoint.');
  userEvent.click(screen.getByRole('button', { name: 'Resolve incident' }));

  expect(await within(await screen.findByRole('link', { name: /Checkout fails/ })).findByText('resolved')).toBeInTheDocument();
  expect(api.state.incidents.find((item) => item.id === 'a')?.resolutionNote).toBe('Fixed the endpoint.');
});

test('edits an incident in the side form', async () => {
  await renderPanel();

  openMenu();
  pick('Edit incident');
  const title = screen.getByLabelText('Bug title *');
  expect(title).toHaveValue('Checkout fails');
  userEvent.clear(title);
  userEvent.type(title, 'Payment fails');
  userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

  expect(await screen.findByRole('alertdialog')).toHaveTextContent('"Payment fails" has been edited successfully');
  expect(screen.getByRole('link', { name: /Payment fails/ })).toBeInTheDocument();
});

test('deletes an incident only after confirmation', async () => {
  await renderPanel();

  openMenu();
  pick('Delete incident');
  userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(screen.getByRole('link', { name: /Checkout fails/ })).toBeInTheDocument();

  openMenu();
  pick('Delete incident');
  userEvent.click(screen.getByRole('button', { name: 'Delete' }));

  expect(await screen.findByRole('alertdialog', { name: /has been deleted successfully/ })).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /Checkout fails/ })).not.toBeInTheDocument();
  expect(api.state.incidents.map((item) => item.id)).toEqual(['b']);
});
