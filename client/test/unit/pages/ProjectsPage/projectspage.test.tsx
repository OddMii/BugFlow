import type { ReactNode } from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { expect, test } from 'vitest';
import ProjectsPage from '../../../../src/pages/ProjectsPage/projectspage';
import { installFakeApi } from '../../../fakeApi';
import { createQueryWrapper } from '../../../queryWrapper';

const createRouterWrapper = () => {
  const QueryWrapper = createQueryWrapper();
  return ({ children }: { children: ReactNode }) => (
    <QueryWrapper>
      <MemoryRouter>{children}</MemoryRouter>
    </QueryWrapper>
  );
};

const heading = (name: string) => screen.queryByRole('heading', { name });

// Waits until the projects are loaded from the (fake) server.
const renderPage = async (api = installFakeApi()) => {
  const view = render(<ProjectsPage />, { wrapper: createRouterWrapper() });
  await screen.findByRole('heading', { name: 'ShopSphere' }).catch(() => undefined);
  return { api, ...view };
};

const confirmSuccess = async (message: string) => {
  expect(await screen.findByRole('alertdialog', { name: message })).toBeInTheDocument();
  userEvent.click(screen.getByRole('button', { name: 'Confirm' }));
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
};

const choose = (project: string, action: string) => {
  userEvent.click(screen.getByRole('button', { name: `Actions for ${project}` }));
  userEvent.click(screen.getByRole('button', { name: action }));
};

test('shows a loading message, then the projects from the server', async () => {
  installFakeApi();
  render(<ProjectsPage />, { wrapper: createRouterWrapper() });

  expect(screen.getByRole('status')).toHaveTextContent('Loading');
  expect(await screen.findByRole('heading', { name: 'ShopSphere' })).toBeInTheDocument();
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
});

test('shows an error and a retry button when the server cannot be reached', async () => {
  const api = installFakeApi();
  api.setOffline(true);
  render(<ProjectsPage />, { wrapper: createRouterWrapper() });

  expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server');

  api.setOffline(false);
  userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByRole('heading', { name: 'ShopSphere' })).toBeInTheDocument();
});

test('a deleted project is deleted on the server and stays deleted after a reload', async () => {
  const { api, unmount } = await renderPage();

  choose('ShopSphere', 'Delete project');
  userEvent.click(await screen.findByRole('button', { name: 'Delete' }));
  await confirmSuccess('The project "ShopSphere" has been deleted successfully');
  expect(heading('ShopSphere')).not.toBeInTheDocument();
  expect(api.requests).toContainEqual(expect.objectContaining({ method: 'DELETE', path: '/api/projects/project-001' }));
  unmount();
  render(<ProjectsPage />, { wrapper: createRouterWrapper() });

  expect(await screen.findByRole('heading', { name: 'TaskFlow' })).toBeInTheDocument();
  expect(heading('ShopSphere')).not.toBeInTheDocument();
});

test('cancelling the confirmation keeps the project', async () => {
  const { api } = await renderPage();

  choose('ShopSphere', 'Delete project');
  userEvent.click(await screen.findByRole('button', { name: 'Cancel' }));

  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(heading('ShopSphere')).toBeInTheDocument();
  expect(api.requests.filter((request) => request.method === 'DELETE')).toEqual([]);
});

test('an edited project is saved on the server and stays edited after a reload', async () => {
  const { api, unmount } = await renderPage();

  choose('ShopSphere', 'Edit project');
  userEvent.clear(screen.getByLabelText('Name *'));
  userEvent.type(screen.getByLabelText('Name *'), 'MegaShop');
  userEvent.click(screen.getByRole('button', { name: 'Save project' }));
  await confirmSuccess('The project "MegaShop" has been edited successfully');
  expect(api.requests).toContainEqual(expect.objectContaining({ method: 'PATCH', path: '/api/projects/project-001' }));
  unmount();
  render(<ProjectsPage />, { wrapper: createRouterWrapper() });

  expect(await screen.findByRole('heading', { name: 'MegaShop' })).toBeInTheDocument();
  expect(heading('ShopSphere')).not.toBeInTheDocument();
});

test('creating a project sends it to the server with the default environments and shows a success message', async () => {
  const { api } = await renderPage();

  userEvent.click(screen.getByRole('button', { name: 'New project +' }));
  userEvent.type(screen.getByLabelText('Name *'), 'Orbit');
  userEvent.type(screen.getByLabelText('Description *'), 'Tracks satellites');
  userEvent.click(screen.getByRole('button', { name: 'React' }));
  userEvent.click(screen.getByRole('button', { name: 'Create project' }));

  await confirmSuccess('The project "Orbit" has been created successfully');
  expect(heading('Orbit')).toBeInTheDocument();
  const created = api.requests.find((request) => request.method === 'POST');
  expect(created?.path).toBe('/api/projects');
  expect(created?.body).toMatchObject({ name: 'Orbit', technologies: ['React'] });
  expect(created?.body?.environments).toEqual([{ name: 'Development' }, { name: 'Staging' }, { name: 'Production' }]);
  expect(created?.body).not.toHaveProperty('id');
});

test('when the server refuses a new project, the form stays open and the reason is shown', async () => {
  const { api } = await renderPage();
  api.failNextChange(409, 'A project with this name already exists.');

  userEvent.click(screen.getByRole('button', { name: 'New project +' }));
  userEvent.type(screen.getByLabelText('Name *'), 'Orbit');
  userEvent.type(screen.getByLabelText('Description *'), 'Tracks satellites');
  userEvent.click(screen.getByRole('button', { name: 'React' }));
  userEvent.click(screen.getByRole('button', { name: 'Create project' }));

  const alert = await screen.findByRole('alertdialog');
  expect(alert).toHaveTextContent('A project with this name already exists.');
  userEvent.click(within(alert).getByRole('button', { name: 'Close' }));
  expect(screen.getByRole('dialog', { name: 'New Project' })).toBeInTheDocument();
  expect(screen.getByLabelText('Name *')).toHaveValue('Orbit');
  expect(heading('Orbit')).not.toBeInTheDocument();
});

test('the new project form is empty after editing', async () => {
  await renderPage();

  choose('ShopSphere', 'Edit project');
  userEvent.click(screen.getByRole('button', { name: 'Close' }));
  userEvent.click(screen.getByRole('button', { name: 'New project +' }));

  expect(screen.getByRole('dialog', { name: 'New Project' })).toBeInTheDocument();
  expect(screen.getByLabelText('Name *')).toHaveValue('');
});

test('searching filters the projects by name', async () => {
  await renderPage();

  userEvent.type(screen.getByRole('searchbox', { name: 'Search projects' }), 'shop');

  expect(heading('ShopSphere')).toBeInTheDocument();
  expect(heading('TaskFlow')).not.toBeInTheDocument();
});

test('a search with no match shows the empty state, and Clear filters restores the list', async () => {
  await renderPage();

  userEvent.type(screen.getByRole('searchbox', { name: 'Search projects' }), 'zzzz');

  expect(screen.getByText('No projects found')).toBeInTheDocument();
  expect(heading('ShopSphere')).not.toBeInTheDocument();

  userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));

  expect(screen.queryByText('No projects found')).not.toBeInTheDocument();
  expect(screen.getByRole('searchbox', { name: 'Search projects' })).toHaveValue('');
  expect(heading('ShopSphere')).toBeInTheDocument();
});

const cardNames = () =>
  screen
    .getAllByRole('heading')
    .map((item) => item.textContent)
    .filter((text) => text !== 'Projects');

const sortBy = (option: string) => {
  userEvent.click(screen.getByRole('button', { name: /Sort projects/ }));
  userEvent.click(screen.getByRole('option', { name: option }));
};

test('sorting by name orders the cards in both directions', async () => {
  await renderPage();

  sortBy('Name: A–Z');
  expect(cardNames()[0]).toBe('AuthGate');
  expect(cardNames()[11]).toBe('Weatherly');

  sortBy('Name: Z–A');
  expect(cardNames()[0]).toBe('Weatherly');
  expect(cardNames()[11]).toBe('AuthGate');
});

test('search and sort work together', async () => {
  await renderPage();

  userEvent.type(screen.getByRole('searchbox', { name: 'Search projects' }), 'k');
  sortBy('Name: A–Z');

  expect(cardNames()).toEqual(['CloudDesk', 'DeployKit', 'FitTrack', 'StockView', 'TaskFlow']);
});

test('a search with spaces around it and different letter case still matches', async () => {
  await renderPage();

  userEvent.type(screen.getByRole('searchbox', { name: 'Search projects' }), '  PAYcore ');

  expect(cardNames()).toEqual(['PayCore']);
});

test('Clear filters also resets the sort', async () => {
  await renderPage();

  sortBy('Name: A–Z');
  userEvent.type(screen.getByRole('searchbox', { name: 'Search projects' }), 'zzzz');
  userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));

  expect(screen.getByRole('button', { name: 'Sort projects: Last updated' })).toBeInTheDocument();
  expect(cardNames()[0]).toBe('DeployKit');
});

test('deleting a project warns about its incidents; the server deletes them with the project', async () => {
  const { api } = await renderPage();
  const before = api.state.incidents.filter((incident) => incident.projectId === 'project-001').length;
  expect(before).toBeGreaterThan(0);

  choose('ShopSphere', 'Delete project');
  expect(await screen.findByRole('alertdialog')).toHaveTextContent(`${before} incidents will also be deleted`.replace('1 incidents', '1 incident'));
  userEvent.click(screen.getByRole('button', { name: 'Delete' }));

  await waitFor(() => expect(heading('ShopSphere')).not.toBeInTheDocument());
  expect(api.state.incidents.some((incident) => incident.projectId === 'project-001')).toBe(false);
  expect(api.state.incidents.some((incident) => incident.projectId === 'project-002')).toBe(true);
});

test('cancelling the deletion keeps the incidents', async () => {
  const { api } = await renderPage();
  const before = api.state.incidents.length;

  choose('ShopSphere', 'Delete project');
  userEvent.click(await screen.findByRole('button', { name: 'Cancel' }));

  expect(api.state.incidents).toHaveLength(before);
});
