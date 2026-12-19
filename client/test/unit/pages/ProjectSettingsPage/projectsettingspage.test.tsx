import { INCIDENTS_STORAGE_KEY } from '../../../../src/features/incidents/hooks/useStoredIncidents';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { renderApp } from '../../../renderApp';
import { PROJECTS_STORAGE_KEY } from '../../../../src/features/projects/hooks/useProjects';

const renderSettings = () => renderApp('/project-001/settings');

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
  expect(screen.getByRole('alertdialog', { name: /^Do you want to delete ShopSphere\? Its \d+ incidents will also be deleted\.$/ })).toBeInTheDocument();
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
  renderApp('/nope/settings');

  expect(screen.getByText(/Project not found/)).toBeInTheDocument();
});

const warning = 'Unsaved changes will be lost. Are you sure you want to continue?';
const openIncidents = () => userEvent.click(screen.getByRole('link', { name: 'Incidents' }));

test('leaving with unsaved changes asks first, and Cancel keeps them', async () => {
  renderSettings();
  userEvent.type(nameField(), ' 2');

  openIncidents();
  const dialog = await screen.findByRole('alertdialog', { name: warning });
  userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));

  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(nameField()).toHaveValue('ShopSphere 2');
});

test('OK drops the changes and continues to the chosen page', async () => {
  renderSettings();
  userEvent.type(nameField(), ' 2');

  openIncidents();
  userEvent.click(await screen.findByRole('button', { name: 'OK' }));

  expect(await screen.findByRole('heading', { name: 'Incidents' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { level: 1, name: 'ShopSphere' })).toBeInTheDocument();
});

test('leaving without changes, or after saving, does not ask', async () => {
  renderSettings();
  userEvent.type(nameField(), ' 2');
  save();
  userEvent.click(screen.getByRole('button', { name: 'Confirm' }));

  openIncidents();

  expect(await screen.findByRole('heading', { name: 'Incidents' })).toBeInTheDocument();
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
});

test('a typed environment name that was not added survives saving and still warns on leaving', async () => {
  renderSettings();
  userEvent.type(screen.getByRole('textbox', { name: 'New environment name' }), 'QA');
  save();
  userEvent.click(screen.getByRole('button', { name: 'Confirm' }));

  expect(screen.getByRole('textbox', { name: 'New environment name' })).toHaveValue('QA');
  openIncidents();

  expect(await screen.findByRole('alertdialog', { name: warning })).toBeInTheDocument();
});

const deleteEnvironment = (name: string) => {
  userEvent.click(screen.getByRole('button', { name: `Delete ${name}` }));
  userEvent.click(screen.getByRole('button', { name: 'Delete' }));
};

test('an environment is deleted only on Save changes, without a deletion message', () => {
  renderSettings();

  deleteEnvironment('Staging');
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(window.localStorage.getItem(PROJECTS_STORAGE_KEY)).toBeNull();

  save();
  expect(
    screen.getByRole('alertdialog', { name: 'The project "ShopSphere" has been edited successfully' }),
  ).toBeInTheDocument();
  userEvent.click(screen.getByRole('button', { name: 'Confirm' }));

  expect(screen.queryByRole('button', { name: 'Delete Staging' })).not.toBeInTheDocument();
});

test('reloading or closing the tab is blocked only while there are unsaved changes', () => {
  renderSettings();
  const isBlocked = () => !window.dispatchEvent(new Event('beforeunload', { cancelable: true }));
  expect(isBlocked()).toBe(false);

  userEvent.type(nameField(), ' 2');

  expect(isBlocked()).toBe(true);
});

test('deleting from settings also deletes the project incidents', () => {
  renderSettings();

  userEvent.click(screen.getByRole('button', { name: 'Delete project' }));
  userEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete' }));

  const stored = window.localStorage.getItem(INCIDENTS_STORAGE_KEY);
  expect(stored).not.toContain('"project-001"');
  expect(stored).toContain('"project-002"');
});
