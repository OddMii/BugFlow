import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { renderApp } from '../../../renderApp';
import { installFakeApi } from '../../../fakeApi';
import type { ApiKey } from '../../../../src/features/apiKeys/types/apiKey.types';

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

const seedKeys = (): ApiKey[] => [
  { id: 'key-1', projectId: 'project-001', name: 'Production Server', keyPrefix: 'bf_a82f', createdAt: daysAgo(3), lastUsedAt: daysAgo(0.001) },
  { id: 'key-2', projectId: 'project-001', name: 'Development Server', keyPrefix: 'bf_b91c', createdAt: daysAgo(2) },
  { id: 'key-3', projectId: 'project-001', name: 'Old Testing Server', keyPrefix: 'bf_c73d', createdAt: daysAgo(5), lastUsedAt: daysAgo(2), revokedAt: daysAgo(1) },
  { id: 'key-x', projectId: 'project-002', name: 'Other Project Key', keyPrefix: 'bf_zzzz', createdAt: daysAgo(1) },
];

test('the Integration tab sits between Incidents and Settings and opens its page', async () => {
  installFakeApi();
  renderApp('/project-001/incidents');
  const nav = await screen.findByRole('navigation', { name: 'Project sections' });
  const links = Array.from(nav.querySelectorAll('a')).map((a) => a.textContent);
  expect(links).toEqual(['Overview', 'Incidents', 'Integration', 'Settings']);

  userEvent.click(screen.getByRole('link', { name: 'Integration' }));
  expect(await screen.findByRole('heading', { name: 'API Keys' })).toBeInTheDocument();
});

test('lists the keys of the project with name, masked key, dates and status', async () => {
  installFakeApi({ apiKeys: seedKeys() });
  renderApp('/project-001/integration');

  const production = (await screen.findByText('Production Server')).closest('li') as HTMLElement;
  expect(within(production).getByText(/^bf_a82f•+$/)).toBeInTheDocument();
  expect(within(production).getByText(/Created: [A-Z][a-z]{2} \d{1,2}, \d{4}/)).toBeInTheDocument();
  expect(within(production).getByText(/Last used: .*ago|just now/)).toBeInTheDocument();
  expect(within(production).getByText('Active')).toBeInTheDocument();

  const development = screen.getByText('Development Server').closest('li') as HTMLElement;
  expect(within(development).getByText('Last used: Never used')).toBeInTheDocument();

  const old = screen.getByText('Old Testing Server').closest('li') as HTMLElement;
  expect(within(old).getByText('Revoked')).toBeInTheDocument();
  expect(within(old).queryByRole('button')).not.toBeInTheDocument();
  expect(screen.queryByText('Other Project Key')).not.toBeInTheDocument();
});

test('never shows a full key or hash', async () => {
  installFakeApi({ apiKeys: seedKeys() });
  renderApp('/project-001/integration');
  await screen.findByText('Production Server');
  expect(document.body.textContent).not.toMatch(/keyHash/i);
});

test('shows a message when the project has no keys', async () => {
  installFakeApi();
  renderApp('/project-001/integration');
  expect(await screen.findByText('No API keys yet.')).toBeInTheDocument();
});

test('revoking asks first, then marks the key as revoked', async () => {
  const api = installFakeApi({ apiKeys: seedKeys() });
  renderApp('/project-001/integration');
  await screen.findByText('Production Server');

  userEvent.click(screen.getByRole('button', { name: 'Actions for Production Server' }));
  userEvent.click(screen.getByRole('menuitem', { name: 'Revoke key' }));
  userEvent.click(await screen.findByRole('button', { name: 'Revoke key' }));

  await waitFor(() => {
    const row = screen.getByText('Production Server').closest('li') as HTMLElement;
    expect(within(row).getByText('Revoked')).toBeInTheDocument();
  });
  expect(api.requests).toContainEqual(expect.objectContaining({ method: 'POST', path: '/api/projects/project-001/api-keys/key-1/revoke' }));
});

test('cancelling the revoke dialog keeps the key active', async () => {
  const api = installFakeApi({ apiKeys: seedKeys() });
  renderApp('/project-001/integration');
  await screen.findByText('Production Server');

  userEvent.click(screen.getByRole('button', { name: 'Actions for Production Server' }));
  userEvent.click(screen.getByRole('menuitem', { name: 'Revoke key' }));
  userEvent.click(await screen.findByRole('button', { name: 'Cancel' }));

  expect(api.requests.some((request) => request.method === 'POST')).toBe(false);
  expect(screen.getAllByText('Active')).toHaveLength(2);
});

test('a failed revoke opens the error dialog', async () => {
  const api = installFakeApi({ apiKeys: seedKeys() });
  renderApp('/project-001/integration');
  await screen.findByText('Production Server');

  api.failNextChange(500, 'Something went wrong.');
  userEvent.click(screen.getByRole('button', { name: 'Actions for Production Server' }));
  userEvent.click(screen.getByRole('menuitem', { name: 'Revoke key' }));
  userEvent.click(await screen.findByRole('button', { name: 'Revoke key' }));

  expect(await screen.findByText('Something went wrong.')).toBeInTheDocument();
  // The confirmation stays open so the user can try again.
  expect(screen.getByText(/Revoke the key "Production Server"/)).toBeInTheDocument();
});

test('an unknown project shows Project not found', async () => {
  installFakeApi();
  renderApp('/nope/integration');
  expect(await screen.findByText(/not found/i)).toBeInTheDocument();
});

test('shows Loading… while the keys load', async () => {
  installFakeApi({ apiKeys: seedKeys() });
  renderApp('/project-001/integration');
  expect(await screen.findByText('Loading…')).toBeInTheDocument();
  await screen.findByText('Production Server');
  expect(screen.queryByText('Loading…')).not.toBeInTheDocument();
});

test('when the server cannot be reached, shows the error and Try again loads the keys', async () => {
  const api = installFakeApi({ apiKeys: seedKeys() });
  renderApp('/project-001/incidents');
  await screen.findByRole('heading', { name: 'Incidents' });

  api.setOffline(true);
  userEvent.click(screen.getByRole('link', { name: 'Integration' }));
  const retry = await screen.findByRole('button', { name: 'Try again' }, { timeout: 5000 });
  expect(screen.getByRole('alert')).toBeInTheDocument();

  api.setOffline(false);
  userEvent.click(retry);
  expect(await screen.findByText('Production Server')).toBeInTheDocument();
});

const openForm = () => userEvent.click(screen.getByRole('button', { name: '+ Create API Key' }));
const nameInput = () => screen.getByLabelText('Name');

test('creating a key adds it to the top of the list and shows the full key once', async () => {
  const api = installFakeApi({ apiKeys: seedKeys() });
  renderApp('/project-001/integration');
  await screen.findByText('Production Server');

  openForm();
  userEvent.type(nameInput(), '  Staging Server ');
  userEvent.click(screen.getByRole('button', { name: 'Create key' }));

  const shown = await screen.findByLabelText('New API key');
  expect(shown.textContent).toMatch(/^bf_/);
  expect(screen.getByText(/will not be shown again/)).toBeInTheDocument();
  expect(api.requests).toContainEqual(
    expect.objectContaining({ method: 'POST', path: '/api/api-keys', body: { projectId: 'project-001', name: 'Staging Server' } }),
  );

  userEvent.click(screen.getByRole('button', { name: 'Done' }));
  expect(screen.queryByLabelText('New API key')).not.toBeInTheDocument();
  const names = within(screen.getByRole('region', { name: 'API Keys' })).getAllByRole('listitem').map((row) => within(row).getByText(/Server$/).textContent);
  expect(names[0]).toBe('Staging Server');
  expect(document.body.textContent).not.toContain(shown.textContent as string);
});

test('the button also works when the project has no keys', async () => {
  installFakeApi();
  renderApp('/project-001/integration');
  await screen.findByText('No API keys yet.');

  openForm();
  userEvent.type(nameInput(), 'First');
  userEvent.click(screen.getByRole('button', { name: 'Create key' }));
  await screen.findByLabelText('New API key');
  userEvent.click(screen.getByRole('button', { name: 'Done' }));

  expect(await screen.findByText('First')).toBeInTheDocument();
  expect(screen.queryByText('No API keys yet.')).not.toBeInTheDocument();
});

test('a name that is too short shows an error and sends nothing', async () => {
  const api = installFakeApi();
  renderApp('/project-001/integration');
  await screen.findByText('No API keys yet.');

  openForm();
  userEvent.type(nameInput(), 'a');
  userEvent.click(screen.getByRole('button', { name: 'Create key' }));

  expect(await screen.findByText(/at least 2 characters/)).toBeInTheDocument();
  expect(api.requests.some((request) => request.method === 'POST')).toBe(false);
});

test('cancel closes the form without creating anything', async () => {
  const api = installFakeApi();
  renderApp('/project-001/integration');
  await screen.findByText('No API keys yet.');

  openForm();
  userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(api.requests.some((request) => request.method === 'POST')).toBe(false);
});

test('a failed create opens the error dialog and keeps the form with the typed name', async () => {
  const api = installFakeApi();
  renderApp('/project-001/integration');
  await screen.findByText('No API keys yet.');

  api.failNextChange(500, 'Something went wrong.');
  openForm();
  userEvent.type(nameInput(), 'CI');
  userEvent.click(screen.getByRole('button', { name: 'Create key' }));

  expect(await screen.findByText('Something went wrong.')).toBeInTheDocument();
  expect(nameInput()).toHaveValue('CI');
  expect(screen.queryByLabelText('New API key')).not.toBeInTheDocument();
});
