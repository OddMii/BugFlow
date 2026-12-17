import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { expect, test } from 'vitest';
import App from '../../../../src/App';
import { PROJECTS_STORAGE_KEY } from '../../../../src/features/projects/hooks/useProjects';

const renderSettings = () =>
  render(
    <MemoryRouter initialEntries={['/project-001/settings']}>
      <App />
    </MemoryRouter>,
  );

const nameField = () => screen.getByLabelText('Project name');
const save = () => userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

test('shows the settings form filled with the project, without a danger zone', () => {
  renderSettings();

  expect(nameField()).toHaveValue('ShopSphere');
  expect(screen.getByLabelText('Description')).toHaveValue(
    'An e-commerce platform for browsing products and managing online orders.',
  );
  expect(screen.getByLabelText('Website URL')).toHaveValue('https://shopsphere.example.com');
  expect(screen.queryByText('Danger Zone')).not.toBeInTheDocument();
  expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toHaveTextContent('ShopSphere');
});

test('the Delete project button is red', () => {
  renderSettings();

  expect(screen.getByRole('button', { name: 'Delete project' })).toHaveStyle({ color: 'rgb(220, 38, 38)' });
  expect(screen.getByText('Permanently delete this project and its associated data.')).toBeInTheDocument();
});

test('saving shows a success message and updates the project everywhere', () => {
  renderSettings();

  userEvent.clear(nameField());
  userEvent.type(nameField(), 'ShopSphere 2');
  save();

  expect(screen.getByRole('alertdialog', { name: 'The project "ShopSphere 2" has been edited successfully' })).toBeInTheDocument();
  userEvent.click(screen.getByRole('button', { name: 'Confirm' }));

  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(screen.getByRole('heading', { level: 1, name: 'ShopSphere 2' })).toBeInTheDocument();
  expect(window.localStorage.getItem(PROJECTS_STORAGE_KEY)).toContain('ShopSphere 2');
});

test('clearing the website removes it from the project', () => {
  renderSettings();

  userEvent.clear(screen.getByLabelText('Website URL'));
  save();
  userEvent.click(screen.getByRole('button', { name: 'Confirm' }));

  expect(screen.getByLabelText('Website URL')).toHaveValue('');
});

test('a too short name is rejected and nothing is saved', () => {
  renderSettings();

  userEvent.clear(nameField());
  userEvent.type(nameField(), 'a');
  save();

  expect(screen.getByText('Name must be 2-50 characters.')).toBeInTheDocument();
  expect(nameField()).toHaveAttribute('aria-invalid', 'true');
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
});

test('a name used by another project is rejected', () => {
  renderSettings();

  userEvent.clear(nameField());
  userEvent.type(nameField(), 'taskflow');
  save();

  expect(screen.getByText('A project with this name already exists.')).toBeInTheDocument();
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
});

test('an empty description and an invalid website are rejected', () => {
  renderSettings();

  userEvent.clear(screen.getByLabelText('Description'));
  userEvent.clear(screen.getByLabelText('Website URL'));
  userEvent.type(screen.getByLabelText('Website URL'), 'not-a-url');
  save();

  expect(screen.getByText('Description must be 2-200 characters.')).toBeInTheDocument();
  expect(screen.getByText('Enter a full URL, for example https://example.com.')).toBeInTheDocument();
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
});

test('cancelling the delete confirmation keeps the project', () => {
  renderSettings();

  userEvent.click(screen.getByRole('button', { name: 'Delete project' }));
  expect(screen.getByRole('alertdialog', { name: 'Do you want to delete ShopSphere?' })).toBeInTheDocument();
  userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(nameField()).toHaveValue('ShopSphere');
});

test('deleting asks for confirmation, shows a success message and returns to the projects page', () => {
  renderSettings();

  userEvent.click(screen.getByRole('button', { name: 'Delete project' }));
  userEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete' }));

  expect(screen.getByRole('alertdialog', { name: 'The project "ShopSphere" has been deleted successfully' })).toBeInTheDocument();
  expect(screen.queryByText(/Project not found/)).not.toBeInTheDocument();
  userEvent.click(screen.getByRole('button', { name: 'Confirm' }));

  expect(screen.getByRole('heading', { name: 'Projects' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'ShopSphere' })).not.toBeInTheDocument();
});

test('an unknown project id shows the not found message', () => {
  render(
    <MemoryRouter initialEntries={['/nope/settings']}>
      <App />
    </MemoryRouter>,
  );

  expect(screen.getByText(/Project not found/)).toBeInTheDocument();
});
