import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { renderApp } from '../../../renderApp';
import { installFakeApi } from '../../../fakeApi';

// Opens the settings page and waits until the (fake) server has sent the project.
const renderSettings = async (api = installFakeApi()) => {
  renderApp('/project-001/settings');
  await screen.findByLabelText('Project name');
  return api;
};

const nameField = () => screen.getByLabelText('Project name');
const save = () => userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

test('shows the settings form filled with the project, without a danger zone', async () => {
  await renderSettings();

  expect(nameField()).toHaveValue('ShopSphere');
  expect(screen.getByLabelText('Description')).toHaveValue(
    'An e-commerce platform for browsing products and managing online orders.',
  );
  expect(screen.getByLabelText('Website URL')).toHaveValue('https://shopsphere.example.com');
  expect(screen.queryByText('Danger Zone')).not.toBeInTheDocument();
  expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toHaveTextContent('ShopSphere');
});

test('the Delete project button is red', async () => {
  await renderSettings();

  expect(screen.getByRole('button', { name: 'Delete project' })).toHaveStyle({ color: 'rgb(220, 38, 38)' });
  expect(screen.getByText('Permanently delete this project and its associated data.')).toBeInTheDocument();
});

test('saving shows a success message and updates the project everywhere', async () => {
  const api = await renderSettings();

  userEvent.clear(nameField());
  userEvent.type(nameField(), 'ShopSphere 2');
  save();

  expect(await screen.findByRole('alertdialog', { name: 'The project "ShopSphere 2" has been edited successfully' })).toBeInTheDocument();
  userEvent.click(screen.getByRole('button', { name: 'Confirm' }));

  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(screen.getByRole('heading', { level: 1, name: 'ShopSphere 2' })).toBeInTheDocument();
  expect(api.state.projects[0].name).toBe('ShopSphere 2');
});

test('clearing the website removes it from the project', async () => {
  const api = await renderSettings();

  userEvent.clear(screen.getByLabelText('Website URL'));
  save();
  userEvent.click(await screen.findByRole('button', { name: 'Confirm' }));

  expect(screen.getByLabelText('Website URL')).toHaveValue('');
  expect(api.state.projects[0].websiteUrl).toBeUndefined();
});

test('a too short name is rejected and nothing is saved', async () => {
  await renderSettings();

  userEvent.clear(nameField());
  userEvent.type(nameField(), 'a');
  save();

  expect(screen.getByText('Name must be 2-50 characters.')).toBeInTheDocument();
  expect(nameField()).toHaveAttribute('aria-invalid', 'true');
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
});

test('a name used by another project is rejected', async () => {
  await renderSettings();

  userEvent.clear(nameField());
  userEvent.type(nameField(), 'taskflow');
  save();

  expect(screen.getByText('A project with this name already exists.')).toBeInTheDocument();
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
});

test('an empty description and an invalid website are rejected', async () => {
  await renderSettings();

  userEvent.clear(screen.getByLabelText('Description'));
  userEvent.clear(screen.getByLabelText('Website URL'));
  userEvent.type(screen.getByLabelText('Website URL'), 'not-a-url');
  save();

  expect(screen.getByText('Description must be 2-200 characters.')).toBeInTheDocument();
  expect(screen.getByText('Enter a full URL, for example https://example.com.')).toBeInTheDocument();
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
});

test('cancelling the delete confirmation keeps the project', async () => {
  await renderSettings();

  userEvent.click(screen.getByRole('button', { name: 'Delete project' }));
  expect(await screen.findByRole('alertdialog', { name: /^Do you want to delete ShopSphere\? Its \d+ incidents will also be deleted\.$/ })).toBeInTheDocument();
  userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(nameField()).toHaveValue('ShopSphere');
});

test('deleting asks for confirmation, shows a success message and returns to the projects page', async () => {
  await renderSettings();

  userEvent.click(screen.getByRole('button', { name: 'Delete project' }));
  userEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete' }));

  expect(await screen.findByRole('alertdialog', { name: 'The project "ShopSphere" has been deleted successfully' })).toBeInTheDocument();
  expect(screen.queryByText(/Project not found/)).not.toBeInTheDocument();
  userEvent.click(screen.getByRole('button', { name: 'Confirm' }));

  expect(await screen.findByRole('heading', { name: 'Projects' })).toBeInTheDocument();
  await waitFor(() => expect(screen.getByRole('heading', { name: 'TaskFlow' })).toBeInTheDocument());
  expect(screen.queryByRole('heading', { name: 'ShopSphere' })).not.toBeInTheDocument();
});

test('an unknown project id shows the not found message', async () => {
  installFakeApi();
  renderApp('/nope/settings');

  expect(await screen.findByText(/Project not found/)).toBeInTheDocument();
});

const warning = 'Unsaved changes will be lost. Are you sure you want to continue?';
const openIncidents = () => userEvent.click(screen.getByRole('link', { name: 'Incidents' }));

test('leaving with unsaved changes asks first, and Cancel keeps them', async () => {
  await renderSettings();
  userEvent.type(nameField(), ' 2');

  openIncidents();
  const dialog = await screen.findByRole('alertdialog', { name: warning });
  userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));

  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(nameField()).toHaveValue('ShopSphere 2');
});

test('OK drops the changes and continues to the chosen page', async () => {
  await renderSettings();
  userEvent.type(nameField(), ' 2');

  openIncidents();
  userEvent.click(await screen.findByRole('button', { name: 'OK' }));

  expect(await screen.findByRole('heading', { name: 'Incidents' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { level: 1, name: 'ShopSphere' })).toBeInTheDocument();
});

test('leaving without changes, or after saving, does not ask', async () => {
  await renderSettings();
  userEvent.type(nameField(), ' 2');
  save();
  userEvent.click(await screen.findByRole('button', { name: 'Confirm' }));

  openIncidents();

  expect(await screen.findByRole('heading', { name: 'Incidents' })).toBeInTheDocument();
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
});

test('a typed environment name that was not added survives saving and still warns on leaving', async () => {
  await renderSettings();
  userEvent.type(screen.getByRole('textbox', { name: 'New environment name' }), 'QA');
  save();
  userEvent.click(await screen.findByRole('button', { name: 'Confirm' }));

  expect(screen.getByRole('textbox', { name: 'New environment name' })).toHaveValue('QA');
  openIncidents();

  expect(await screen.findByRole('alertdialog', { name: warning })).toBeInTheDocument();
});

const deleteEnvironment = (name: string) => {
  userEvent.click(screen.getByRole('button', { name: `Delete ${name}` }));
  userEvent.click(screen.getByRole('button', { name: 'Delete' }));
};

test('an environment is deleted only on Save changes, without a deletion message', async () => {
  const api = await renderSettings();

  deleteEnvironment('Staging');
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(api.requests.filter((request) => request.method !== 'GET')).toEqual([]);

  save();
  expect(
    await screen.findByRole('alertdialog', { name: 'The project "ShopSphere" has been edited successfully' }),
  ).toBeInTheDocument();
  userEvent.click(screen.getByRole('button', { name: 'Confirm' }));

  expect(screen.queryByRole('button', { name: 'Delete Staging' })).not.toBeInTheDocument();
  expect(api.state.projects[0].environments.map((environment) => environment.name)).toEqual(['Development', 'Production']);
});

test('a new environment is sent without an id, and the saved form shows the id the server gave it', async () => {
  // The real server gives environments ids like these (24 hex characters); only those are sent back.
  const api = installFakeApi();
  api.state.projects[0].environments = [
    { id: '64b000000000000000000001', name: 'Development' },
    { id: '64b000000000000000000002', name: 'Staging' },
    { id: '64b000000000000000000003', name: 'Production' },
  ];
  await renderSettings(api);

  userEvent.type(screen.getByRole('textbox', { name: 'New environment name' }), 'QA');
  userEvent.click(screen.getByRole('button', { name: 'Add +' }));
  save();
  userEvent.click(await screen.findByRole('button', { name: 'Confirm' }));

  const sent = api.requests.find((request) => request.method === 'PATCH')?.body?.environments;
  expect(sent).toEqual([
    { id: '64b000000000000000000001', name: 'Development' },
    { id: '64b000000000000000000002', name: 'Staging' },
    { id: '64b000000000000000000003', name: 'Production' },
    { name: 'QA' },
  ]);
  expect(screen.getByRole('textbox', { name: 'Environment 4 name' })).toHaveValue('QA');
  // The form matches the stored project again, so leaving does not warn.
  openIncidents();
  expect(await screen.findByRole('heading', { name: 'Incidents' })).toBeInTheDocument();
});

test('when the server refuses the changes, the reason is shown and the form keeps what was typed', async () => {
  const api = await renderSettings();
  api.failNextChange(409, 'A project with this name already exists.');

  userEvent.type(nameField(), ' 2');
  save();

  const alert = await screen.findByRole('alertdialog');
  expect(alert).toHaveTextContent('A project with this name already exists.');
  userEvent.click(within(alert).getByRole('button', { name: 'Close' }));
  expect(nameField()).toHaveValue('ShopSphere 2');
});

test('reloading or closing the tab is blocked only while there are unsaved changes', async () => {
  await renderSettings();
  const isBlocked = () => !window.dispatchEvent(new Event('beforeunload', { cancelable: true }));
  expect(isBlocked()).toBe(false);

  userEvent.type(nameField(), ' 2');

  expect(isBlocked()).toBe(true);
});

test('deleting from settings also deletes the project incidents', async () => {
  const api = await renderSettings();

  userEvent.click(screen.getByRole('button', { name: 'Delete project' }));
  userEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete' }));

  await screen.findByRole('alertdialog', { name: /has been deleted/ });
  expect(api.state.incidents.some((incident) => incident.projectId === 'project-001')).toBe(false);
  expect(api.state.incidents.some((incident) => incident.projectId === 'project-002')).toBe(true);
});
