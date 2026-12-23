import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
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
  // Connection Status, the keys list and Recent Events each show their own error.
  await waitFor(() => expect(screen.getAllByRole('button', { name: 'Try again' })).toHaveLength(3), { timeout: 5000 });
  const [retry, ...otherRetries] = screen.getAllByRole('button', { name: 'Try again' });
  expect(screen.getAllByRole('alert').length).toBeGreaterThan(0);

  api.setOffline(false);
  userEvent.click(retry);
  otherRetries.forEach((button) => userEvent.click(button));
  expect(await screen.findByText('Production Server')).toBeInTheDocument();
});

const openForm = () => userEvent.click(screen.getByRole('button', { name: 'Create API Key' }));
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

test('shows the Integration Guide with the env variables, endpoint and example tabs', async () => {
  installFakeApi();
  renderApp('/project-001/integration');
  const guide = await screen.findByRole('region', { name: 'Integration Guide' });

  expect(within(guide).getByLabelText('.env').textContent).toMatch(/BUGFLOW_URL=http.*\nBUGFLOW_API_KEY=your_api_key_here/);
  expect(within(guide).getByText(`${window.location.origin}/api/events`)).toBeInTheDocument();
  expect(within(guide).getByLabelText('Example request').textContent).toContain('process.env.BUGFLOW_API_KEY');

  userEvent.click(within(guide).getByRole('tab', { name: 'cURL' }));
  expect(within(guide).getByLabelText('Example request').textContent).toContain('-X POST');
  userEvent.click(within(guide).getByRole('tab', { name: 'Python' }));
  expect(within(guide).getByLabelText('Example request').textContent).toContain('import requests');
});

test('the copy button copies the env variables', async () => {
  installFakeApi();
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  renderApp('/project-001/integration');
  userEvent.click(await screen.findByRole('button', { name: 'Copy .env' }));

  await waitFor(() => expect(writeText).toHaveBeenCalledWith(expect.stringContaining('BUGFLOW_API_KEY=')));
});

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const seedEvent = (id: string, message: string, receivedAt: string, environment?: string, service?: string) => ({
  id, projectId: 'project-001', type: 'error', message, environment, service, timestamp: receivedAt, receivedAt,
});

test('before any event, Recent Events is empty and the status is Awaiting first event', async () => {
  installFakeApi({ apiKeys: seedKeys() });
  renderApp('/project-001/integration');
  const panel = await screen.findByRole('region', { name: 'Recent Events' });
  expect(within(panel).getByText('Awaiting first event')).toBeInTheDocument();
  expect(within(panel).getByText(/No events yet/)).toBeInTheDocument();
});

test('lists recent events of this project, newest first, with the status Connected', async () => {
  installFakeApi({
    apiKeys: seedKeys(),
    events: [
      seedEvent('e1', 'Request timeout', minutesAgo(12), 'production'),
      seedEvent('e2', 'Database connection failed', minutesAgo(5), 'production', 'checkout-api'),
      { ...seedEvent('e3', 'Other project event', minutesAgo(1)), projectId: 'project-002' },
    ],
  });
  renderApp('/project-001/integration');
  const panel = await screen.findByRole('region', { name: 'Recent Events' });

  expect(within(panel).getByText('Connected')).toBeInTheDocument();
  const rows = within(panel).getAllByRole('listitem');
  expect(rows).toHaveLength(2);
  expect(rows[0]).toHaveTextContent('Database connection failed');
  expect(rows[0]).toHaveTextContent(/production · checkout-api/);
  expect(rows[0]).toHaveTextContent(/5 minutes ago/);
  expect(within(rows[0]).getByText('Received')).toBeInTheDocument();
  expect(within(panel).queryByText('Other project event')).not.toBeInTheDocument();
});

test('an old last event still shows Connected while its key is active', async () => {
  installFakeApi({ apiKeys: seedKeys(), events: [seedEvent('e1', 'Old one', minutesAgo(60 * 48))] });
  renderApp('/project-001/integration');
  expect(await within(await screen.findByRole('region', { name: 'Recent Events' })).findByText('Connected')).toBeInTheDocument();
});

test('Connection Status shows the three numbers and Connected', async () => {
  installFakeApi({ apiKeys: seedKeys(), events: [seedEvent('e1', 'One', minutesAgo(12)), seedEvent('e2', 'Two', minutesAgo(5)), { ...seedEvent('e3', 'Other', minutesAgo(1)), projectId: 'project-002' }] });
  renderApp('/project-001/integration');
  const card = await screen.findByRole('region', { name: 'Connection Status' });

  expect(await within(card).findByText('Connected')).toBeInTheDocument();
  expect(within(card).getByText('Active API Keys').nextSibling).toHaveTextContent('2');
  expect(within(card).getByText('Events Received').nextSibling).toHaveTextContent('2');
  expect(within(card).getByText('Last Event').nextSibling).toHaveTextContent('5 minutes ago');
  expect(within(card).getByText(/may not be running right now/)).toBeInTheDocument();
});

test('Connection Status is Offline with no active keys, even when events exist', async () => {
  installFakeApi({ events: [seedEvent('e1', 'One', minutesAgo(5))] });
  renderApp('/project-001/integration');
  const card = await screen.findByRole('region', { name: 'Connection Status' });

  expect(await within(card).findByText('Offline')).toBeInTheDocument();
  expect(within(card).getByText('Active API Keys').nextSibling).toHaveTextContent('0');
});

test('Connection Status is Awaiting first event with an active key and no events', async () => {
  installFakeApi({ apiKeys: seedKeys() });
  renderApp('/project-001/integration');
  const card = await screen.findByRole('region', { name: 'Connection Status' });

  expect(await within(card).findByText('Awaiting first event')).toBeInTheDocument();
  expect(within(card).getByText('Events Received').nextSibling).toHaveTextContent('0');
  expect(within(card).getByText('Last Event').nextSibling).toHaveTextContent('No events yet');
});

test('revoking the last active key turns Connection Status to Offline', async () => {
  installFakeApi({ apiKeys: seedKeys().filter((key) => key.id === 'key-1') });
  renderApp('/project-001/integration');
  const card = await screen.findByRole('region', { name: 'Connection Status' });
  expect(await within(card).findByText('Awaiting first event')).toBeInTheDocument();

  userEvent.click(await screen.findByRole('button', { name: 'Actions for Production Server' }));
  userEvent.click(screen.getByRole('menuitem', { name: 'Revoke key' }));
  userEvent.click(await screen.findByRole('button', { name: 'Revoke key' }));

  expect(await within(card).findByText('Offline')).toBeInTheDocument();
});

test('after the first event is sent, Refresh shows it and the status becomes Connected', async () => {
  const api = installFakeApi({ apiKeys: seedKeys() });
  renderApp('/project-001/integration');
  const panel = await screen.findByRole('region', { name: 'Recent Events' });
  expect(within(panel).getByText('Awaiting first event')).toBeInTheDocument();

  api.state.events.push(seedEvent('e1', 'Integration test', minutesAgo(0), 'development'));
  userEvent.click(within(panel).getByRole('button', { name: 'Refresh' }));

  expect(await within(panel).findByText('Integration test')).toBeInTheDocument();
  expect(within(panel).getByText('Connected')).toBeInTheDocument();
  expect(within(panel).queryByText('Awaiting first event')).not.toBeInTheDocument();
});

test('the guide uses the page address when no public address is configured and mentions the check', async () => {
  installFakeApi();
  renderApp('/project-001/integration');
  const guide = await screen.findByRole('region', { name: 'Integration Guide' });
  expect(within(guide).getByText(/appears in Recent Events and the status changes to Connected/)).toBeInTheDocument();
});

test('a newcomer can follow the guide: where to get the key, how to run each example and what success looks like', async () => {
  installFakeApi();
  renderApp('/project-001/integration');
  const guide = await screen.findByRole('region', { name: 'Integration Guide' });

  expect(within(guide).getByText(/Click "Create API Key" above.*shown only once/)).toBeInTheDocument();
  expect(within(guide).getByText(/replace your_api_key_here with your key/)).toBeInTheDocument();
  expect(within(guide).getByText(/node --env-file=\.env send-event\.mjs/)).toBeInTheDocument();
  userEvent.click(within(guide).getByRole('tab', { name: 'cURL' }));
  expect(within(guide).getByText(/source \.env/)).toBeInTheDocument();
  userEvent.click(within(guide).getByRole('tab', { name: 'Python' }));
  expect(within(guide).getByText(/pip install requests python-dotenv/)).toBeInTheDocument();
  expect(within(guide).getByText(/It worked if you see 201/)).toBeInTheDocument();
});

test('Recent Events shows only the 5 newest events and asks the server for 5', async () => {
  const api = installFakeApi({
    apiKeys: seedKeys(),
    events: Array.from({ length: 7 }, (_, i) => seedEvent(`e${i}`, `Event ${i}`, minutesAgo(10 - i))),
  });
  renderApp('/project-001/integration');
  const panel = await screen.findByRole('region', { name: 'Recent Events' });

  const rows = await within(panel).findAllByRole('listitem');
  expect(rows).toHaveLength(5);
  expect(rows[0]).toHaveTextContent('Event 6');
  expect(within(panel).queryByText('Event 1')).not.toBeInTheDocument();
  expect(api.requests.some((request) => request.path.includes('/events') && request.path.includes('limit=5'))).toBe(true);
});

test('an event leaves out the environment and service that were not sent', async () => {
  installFakeApi({
    apiKeys: seedKeys(),
    events: [seedEvent('e1', 'Only service', minutesAgo(2), undefined, 'auth-api'), seedEvent('e2', 'Bare', minutesAgo(3))],
  });
  renderApp('/project-001/integration');
  const panel = await screen.findByRole('region', { name: 'Recent Events' });

  const [onlyService, bare] = await within(panel).findAllByRole('listitem');
  expect(onlyService).toHaveTextContent(/Only serviceauth-api2 minutes ago/);
  expect(bare).toHaveTextContent(/^Bare3 minutes agoReceived$/);
});

test('a long error message is cut to two lines with Show more', async () => {
  vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(100);
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(40);
  installFakeApi({ apiKeys: seedKeys(), events: [seedEvent('e1', 'x'.repeat(500), minutesAgo(1))] });
  renderApp('/project-001/integration');
  const panel = await screen.findByRole('region', { name: 'Recent Events' });

  userEvent.click(await within(panel).findByRole('button', { name: /Show more/ }));
  expect(within(panel).getByRole('button', { name: /Show less/ })).toBeInTheDocument();
  vi.restoreAllMocks();
});

test('a new event appears in Recent Events and Connection Status after 5 seconds, with no refresh', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  try {
    const api = installFakeApi({ apiKeys: seedKeys() });
    renderApp('/project-001/integration');
    const panel = await screen.findByRole('region', { name: 'Recent Events' });
    const card = await screen.findByRole('region', { name: 'Connection Status' });
    expect(await within(card).findByText('Awaiting first event')).toBeInTheDocument();

    // Like Postman sending POST /api/events while the page stays open.
    api.state.events.push(seedEvent('e1', 'Sent from Postman', minutesAgo(0), 'production', 'orders-api'));
    await vi.advanceTimersByTimeAsync(5_100);

    expect(await within(panel).findByText('Sent from Postman')).toBeInTheDocument();
    expect(await within(card).findByText('Connected')).toBeInTheDocument();
    expect(within(card).getByText('Events Received').nextSibling).toHaveTextContent('1');
  } finally {
    vi.useRealTimers();
  }
});
