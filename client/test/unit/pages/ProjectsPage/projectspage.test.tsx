import { INCIDENTS_STORAGE_KEY } from '../../../../src/features/incidents/hooks/useStoredIncidents';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { expect, test } from 'vitest';
import ProjectsPage from '../../../../src/pages/ProjectsPage/projectspage';

const heading = (name: string) => screen.queryByRole('heading', { name });

const confirmSuccess = (message: string) => {
  expect(screen.getByRole('alertdialog', { name: message })).toBeInTheDocument();
  userEvent.click(screen.getByRole('button', { name: 'Confirm' }));
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
};

const choose = (project: string, action: string) => {
  userEvent.click(screen.getByRole('button', { name: `Actions for ${project}` }));
  userEvent.click(screen.getByRole('button', { name: action }));
};

test('a deleted project stays deleted after a reload', () => {
  const { unmount } = render(<ProjectsPage />, { wrapper: MemoryRouter });

  choose('ShopSphere', 'Delete project');
  userEvent.click(screen.getByRole('button', { name: 'Delete' }));
  confirmSuccess('The project "ShopSphere" has been deleted successfully');
  expect(heading('ShopSphere')).not.toBeInTheDocument();
  unmount();
  render(<ProjectsPage />, { wrapper: MemoryRouter });

  expect(heading('ShopSphere')).not.toBeInTheDocument();
  expect(heading('TaskFlow')).toBeInTheDocument();
});

test('cancelling the confirmation keeps the project', () => {
  render(<ProjectsPage />, { wrapper: MemoryRouter });

  choose('ShopSphere', 'Delete project');
  userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(heading('ShopSphere')).toBeInTheDocument();
});

test('an edited project stays edited after a reload', () => {
  const { unmount } = render(<ProjectsPage />, { wrapper: MemoryRouter });

  choose('ShopSphere', 'Edit project');
  userEvent.clear(screen.getByLabelText('Name *'));
  userEvent.type(screen.getByLabelText('Name *'), 'MegaShop');
  userEvent.click(screen.getByRole('button', { name: 'Save project' }));
  confirmSuccess('The project "MegaShop" has been edited successfully');
  unmount();
  render(<ProjectsPage />, { wrapper: MemoryRouter });

  expect(heading('MegaShop')).toBeInTheDocument();
  expect(heading('ShopSphere')).not.toBeInTheDocument();
});

test('creating a project shows a success message', () => {
  render(<ProjectsPage />, { wrapper: MemoryRouter });

  userEvent.click(screen.getByRole('button', { name: 'New project +' }));
  userEvent.type(screen.getByLabelText('Name *'), 'Orbit');
  userEvent.type(screen.getByLabelText('Description *'), 'Tracks satellites');
  userEvent.click(screen.getByRole('button', { name: 'React' }));
  userEvent.click(screen.getByRole('button', { name: 'Create project' }));

  confirmSuccess('The project "Orbit" has been created successfully');
  expect(heading('Orbit')).toBeInTheDocument();
});

test('the new project form is empty after editing', () => {
  render(<ProjectsPage />, { wrapper: MemoryRouter });

  choose('ShopSphere', 'Edit project');
  userEvent.click(screen.getByRole('button', { name: 'Close' }));
  userEvent.click(screen.getByRole('button', { name: 'New project +' }));

  expect(screen.getByRole('dialog', { name: 'New Project' })).toBeInTheDocument();
  expect(screen.getByLabelText('Name *')).toHaveValue('');
});

test('searching filters the projects by name', () => {
  render(<ProjectsPage />, { wrapper: MemoryRouter });

  userEvent.type(screen.getByRole('searchbox', { name: 'Search projects' }), 'shop');

  expect(heading('ShopSphere')).toBeInTheDocument();
  expect(heading('TaskFlow')).not.toBeInTheDocument();
});

test('a search with no match shows the empty state, and Clear filters restores the list', () => {
  render(<ProjectsPage />, { wrapper: MemoryRouter });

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

test('sorting by name orders the cards in both directions', () => {
  render(<ProjectsPage />, { wrapper: MemoryRouter });

  sortBy('Name: A–Z');
  expect(cardNames()[0]).toBe('AuthGate');
  expect(cardNames()[11]).toBe('Weatherly');

  sortBy('Name: Z–A');
  expect(cardNames()[0]).toBe('Weatherly');
  expect(cardNames()[11]).toBe('AuthGate');
});

test('search and sort work together', () => {
  render(<ProjectsPage />, { wrapper: MemoryRouter });

  userEvent.type(screen.getByRole('searchbox', { name: 'Search projects' }), 'k');
  sortBy('Name: A–Z');

  expect(cardNames()).toEqual(['CloudDesk', 'DeployKit', 'FitTrack', 'StockView', 'TaskFlow']);
});

test('a search with spaces around it and different letter case still matches', () => {
  render(<ProjectsPage />, { wrapper: MemoryRouter });

  userEvent.type(screen.getByRole('searchbox', { name: 'Search projects' }), '  PAYcore ');

  expect(cardNames()).toEqual(['PayCore']);
});

test('Clear filters also resets the sort', () => {
  render(<ProjectsPage />, { wrapper: MemoryRouter });

  sortBy('Name: A–Z');
  userEvent.type(screen.getByRole('searchbox', { name: 'Search projects' }), 'zzzz');
  userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));

  expect(screen.getByRole('button', { name: 'Sort projects: Last updated' })).toBeInTheDocument();
  expect(cardNames()[0]).toBe('DeployKit');
});

test('deleting a project warns about its incidents and deletes them', () => {
  render(<ProjectsPage />, { wrapper: MemoryRouter });

  choose('ShopSphere', 'Delete project');
  expect(screen.getByRole('alertdialog')).toHaveTextContent(/incidents will also be deleted/);
  userEvent.click(screen.getByRole('button', { name: 'Delete' }));

  const stored = window.localStorage.getItem(INCIDENTS_STORAGE_KEY);
  expect(stored).not.toContain('"project-001"');
  expect(stored).toContain('"project-002"');
});

test('cancelling the deletion keeps the incidents', () => {
  render(<ProjectsPage />, { wrapper: MemoryRouter });

  choose('ShopSphere', 'Delete project');
  userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

  expect(window.localStorage.getItem(INCIDENTS_STORAGE_KEY)).toBeNull();
});
