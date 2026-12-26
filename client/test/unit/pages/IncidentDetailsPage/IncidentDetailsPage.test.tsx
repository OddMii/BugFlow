import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { renderApp } from '../../../renderApp';
import { installFakeApi, seedIncidents } from '../../../fakeApi';
import type { Incident } from '../../../../src/features/incidents/types/incident.types';

const [incident] = seedIncidents();
const path = `/${incident.projectId}/incidents/${incident.id}`;
const click = (name: string) => userEvent.click(screen.getByRole('button', { name }));

// Opens the page and waits until the project and the incident are loaded from the (fake) server.
const open = async (changes: Partial<Incident> = {}, pagePath = path) => {
  const api = installFakeApi({ incidents: seedIncidents().map((item) => (item.id === incident.id ? { ...item, ...changes } : item)) });
  renderApp(pagePath);
  await screen.findByRole('navigation', { name: 'Breadcrumb' });
  await waitFor(() => expect(screen.queryByRole('status')).not.toBeInTheDocument());
  return api;
};
const current = (api: Awaited<ReturnType<typeof open>>) => api.state.incidents.find((item) => item.id === incident.id);

test('editing opens a filled form and saves the changes on the server', async () => {
  const api = await open();
  click('Edit incident');
  const form = screen.getByRole('dialog', { name: 'Edit Bug' });
  const title = within(form).getByRole('textbox', { name: 'Bug title *' });
  expect(title).toHaveValue(incident.title);
  expect(within(form).getByRole('textbox', { name: 'Description *' })).toHaveValue(incident.description);
  expect(within(form).getByRole('combobox', { name: 'Severity *' })).toHaveValue(incident.severity);

  userEvent.clear(title);
  userEvent.type(title, 'Renamed bug');
  click('Save changes');

  expect(await screen.findByRole('alertdialog', { name: /"Renamed bug" has been edited/ })).toBeInTheDocument();
  click('Confirm');
  expect(screen.getByRole('heading', { name: 'Renamed bug' })).toBeInTheDocument();
  expect(api.state.incidents).toHaveLength(seedIncidents().length);
  expect(current(api)).toMatchObject({ title: 'Renamed bug', createdAt: incident.createdAt });
  expect(api.requests).toContainEqual(expect.objectContaining({ method: 'PATCH', path: `/api/incidents/${incident.id}` }));
});

test('emptying an optional field in an edit sends an empty text, so the server clears it', async () => {
  const api = await open();
  click('Edit incident');
  userEvent.clear(screen.getByRole('textbox', { name: /Steps to reproduce/ }));
  click('Save changes');
  await screen.findByRole('alertdialog');

  const sent = api.requests.find((request) => request.method === 'PATCH')?.body;
  expect(sent).toMatchObject({ stepsToReproduce: '' });
  expect(sent).not.toHaveProperty('status');
  expect(current(api)?.stepsToReproduce).toBeUndefined();
});

test('an invalid edit shows an error and sends nothing', async () => {
  const api = await open();
  click('Edit incident');
  userEvent.clear(screen.getByRole('textbox', { name: 'Bug title *' }));
  click('Save changes');

  expect(screen.getByText('Title must be 2-120 characters.')).toBeInTheDocument();
  expect(api.requests.filter((request) => request.method !== 'GET')).toEqual([]);
});

test('when the server refuses the edit, the reason is shown and the form keeps what was typed', async () => {
  const api = await open();
  api.failNextChange(409, 'A resolved incident cannot be edited.');
  click('Edit incident');
  userEvent.type(screen.getByRole('textbox', { name: 'Bug title *' }), ' changed');
  click('Save changes');

  const alert = await screen.findByRole('alertdialog');
  expect(alert).toHaveTextContent('A resolved incident cannot be edited.');
  userEvent.click(within(alert).getByRole('button', { name: 'Close' }));
  expect(screen.getByRole('textbox', { name: 'Bug title *' })).toHaveValue(`${incident.title} changed`);
});

test('closing the edit form keeps the incident as it was', async () => {
  await open();
  click('Edit incident');
  userEvent.type(screen.getByRole('textbox', { name: 'Bug title *' }), ' changed');
  click('Close');

  expect(screen.getByRole('heading', { name: incident.title })).toBeInTheDocument();
  click('Edit incident');
  expect(screen.getByRole('textbox', { name: 'Bug title *' })).toHaveValue(incident.title);
});

test('cancelling a delete keeps the incident', async () => {
  const api = await open();
  click('Delete incident');
  click('Cancel');

  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(screen.getByRole('heading', { name: incident.title })).toBeInTheDocument();
  expect(current(api)).toBeDefined();
});

test('a confirmed delete removes the incident on the server and returns to the list', async () => {
  const api = await open();
  click('Delete incident');
  click('Delete');

  expect(await screen.findByRole('alertdialog', { name: /has been deleted/ })).toBeInTheDocument();
  expect(screen.queryByText('Incident not found.')).not.toBeInTheDocument();
  expect(current(api)).toBeUndefined();

  click('Confirm');
  expect(await screen.findByRole('heading', { name: 'Incidents' })).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByText(incident.title)).not.toBeInTheDocument());
});

test('deleting an incident does not renumber the others', async () => {
  await open();
  click('Delete incident');
  click('Delete');
  userEvent.click(await screen.findByRole('button', { name: 'Confirm' }));

  expect(await screen.findByRole('link', { name: /BUG-002/ })).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /BUG-001/ })).not.toBeInTheDocument();
});

test('an incident of a deleted environment shows Unknown and is saved without one', async () => {
  const api = await open({ environmentId: 'env-deleted' });
  expect(screen.getByText('Unknown / Not specified')).toBeInTheDocument();

  click('Edit incident');
  expect(screen.getByRole('combobox', { name: 'Environment' })).toHaveValue('');
  click('Save changes');
  await screen.findByRole('alertdialog');

  expect(current(api)).toMatchObject({ environmentId: null });
});

test.each(['open', 'investigating', 'resolved'] as const)('shows the current status %s once', async (status) => {
  await open({ status });

  expect(screen.getByText(new RegExp(`^${status}$`, 'i'))).toHaveTextContent(status);
  if (status !== 'open') expect(screen.queryByText(/^open$/i)).not.toBeInTheDocument();
});

test.each(['open', 'investigating'] as const)('resolving an %s incident with a note shows the resolution', async (status) => {
  const api = await open({ status });
  expect(screen.queryByRole('region', { name: 'Resolution' })).not.toBeInTheDocument();

  click('Resolve incident');
  const form = screen.getByRole('form', { name: 'Resolve incident' });
  const note = within(form).getByRole('textbox', { name: 'Resolution note (optional)' });
  expect(note).toHaveFocus();
  userEvent.type(note, '  Fixed the endpoint.  ');
  userEvent.click(within(form).getByRole('button', { name: 'Resolve incident' }));

  const resolution = await screen.findByRole('region', { name: 'Resolution' });
  expect(within(resolution).getByText('Fixed the endpoint.')).toBeInTheDocument();
  expect(within(resolution).getByText(/^Resolved on /)).toBeInTheDocument();
  expect(screen.getByText(/^resolved$/i)).toBeInTheDocument();
  expect(screen.queryByRole('form')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Resolve incident' })).not.toBeInTheDocument();
  expect(api.requests).toContainEqual(
    expect.objectContaining({ method: 'POST', path: `/api/incidents/${incident.id}/status`, body: { status: 'resolved', resolutionNote: 'Fixed the endpoint.' } }),
  );
  expect(current(api)).toMatchObject({
    status: 'resolved',
    resolutionNote: 'Fixed the endpoint.',
    statusHistory: expect.arrayContaining([expect.objectContaining({ previousStatus: status, newStatus: 'resolved' })]),
  });
});

test('an incident can be resolved without a note', async () => {
  const api = await open({ status: 'open' });
  click('Resolve incident');
  userEvent.click(within(screen.getByRole('form')).getByRole('button', { name: 'Resolve incident' }));

  expect(await screen.findByRole('region', { name: 'Resolution' })).toBeInTheDocument();
  expect(screen.queryByText('Resolution note')).not.toBeInTheDocument();
  expect(api.requests.find((request) => request.path.endsWith('/status'))?.body).toEqual({ status: 'resolved' });
});

test('when the server refuses a status change, the reason is shown and the status stays', async () => {
  const api = await open({ status: 'open' });
  api.failNextChange(409, 'This status change is not allowed.');
  click('Resolve incident');
  userEvent.click(within(screen.getByRole('form')).getByRole('button', { name: 'Resolve incident' }));

  expect(await screen.findByRole('alertdialog')).toHaveTextContent('This status change is not allowed.');
  expect(screen.queryByRole('region', { name: 'Resolution' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Status: open' })).toBeInTheDocument();
});

test.each(['Cancel', 'Close'])('%s on the resolve card changes nothing and drops the note', async (button) => {
  const api = await open({ status: 'open' });
  click('Resolve incident');
  userEvent.type(screen.getByRole('textbox', { name: 'Resolution note (optional)' }), 'Draft');
  click(button);

  expect(screen.queryByRole('form')).not.toBeInTheDocument();
  expect(current(api)?.status).toBe('open');
  click('Resolve incident');
  expect(screen.getByRole('textbox', { name: 'Resolution note (optional)' })).toHaveValue('');
});

test('the resolution note is limited to 500 characters', async () => {
  await open({ status: 'open' });
  click('Resolve incident');

  expect(screen.getByRole('textbox', { name: 'Resolution note (optional)' })).toHaveAttribute('maxlength', '500');
  expect(screen.getByText('0/500')).toBeInTheDocument();
});

const resolved = { status: 'resolved', resolutionNote: 'Patched.', resolvedAt: '2026-12-20T10:30:00.000Z' } as const;

test('a resolved incident offers Reopen instead of Edit and Resolve', async () => {
  await open(resolved);

  expect(screen.getByRole('button', { name: 'Reopen incident' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Edit incident' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Resolve incident' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Delete incident' })).toBeInTheDocument();
});

test.each(['open', 'investigating'] as const)('an %s incident cannot be reopened', async (status) => {
  await open({ status });

  expect(screen.queryByRole('button', { name: 'Reopen incident' })).not.toBeInTheDocument();
});

test('reopening sets the status to open and removes the resolution', async () => {
  const api = await open(resolved);
  click('Reopen incident');

  expect(await screen.findByRole('button', { name: 'Edit incident' })).toBeInTheDocument();
  expect(screen.getByText(/^open$/i)).toBeInTheDocument();
  expect(screen.queryByRole('region', { name: 'Resolution' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Reopen incident' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Resolve incident' })).toBeInTheDocument();
  expect(screen.queryByRole('form')).not.toBeInTheDocument();
  expect(current(api)).toMatchObject({
    status: 'open',
    statusHistory: [expect.objectContaining({ previousStatus: 'resolved', newStatus: 'open' })],
  });
  expect(current(api)).not.toHaveProperty('resolutionNote', 'Patched.');
  expect(current(api)?.resolvedAt).toBeUndefined();
});

test('the status can be changed to investigating and back, and is saved', async () => {
  const api = await open({ status: 'open' });
  click('Status: open');
  userEvent.click(screen.getByRole('menuitemradio', { name: 'investigating' }));
  userEvent.click(await screen.findByRole('button', { name: 'Status: investigating' }));
  userEvent.click(screen.getByRole('menuitemradio', { name: 'open' }));

  expect(await screen.findByRole('button', { name: 'Status: open' })).toBeInTheDocument();
  expect(current(api)).toMatchObject({
    status: 'open',
    statusHistory: [
      expect.objectContaining({ previousStatus: 'open', newStatus: 'investigating' }),
      expect.objectContaining({ previousStatus: 'investigating', newStatus: 'open' }),
    ],
  });
});

test('a resolved incident has no status dropdown', async () => {
  await open(resolved);

  expect(screen.queryByRole('button', { name: /^Status:/ })).not.toBeInTheDocument();
});

test('the breadcrumb leads from the projects through the project and its incidents to the bug number', async () => {
  await open();
  const breadcrumb = screen.getByRole('navigation', { name: 'Breadcrumb' });
  expect(within(breadcrumb).getByRole('link', { name: 'Projects' })).toHaveAttribute('href', '/');
  expect(within(breadcrumb).getAllByRole('link')[1]).toHaveAttribute('href', `/${incident.projectId}`);
  expect(within(breadcrumb).getByRole('link', { name: 'Incidents' })).toHaveAttribute('href', `/${incident.projectId}/incidents`);
  expect(within(breadcrumb).getByText(/^BUG-\d{3}$/)).toHaveAttribute('aria-current', 'page');
});

test('the breadcrumb of a missing incident ends at the incidents list', async () => {
  await open({}, `/${incident.projectId}/incidents/missing`);
  const breadcrumb = screen.getByRole('navigation', { name: 'Breadcrumb' });
  expect(within(breadcrumb).getAllByRole('link')).toHaveLength(3);
  expect(within(breadcrumb).queryByText(/BUG-/)).not.toBeInTheDocument();
});

test('a server that cannot be reached shows an error and a retry button', async () => {
  const api = installFakeApi();
  api.setOffline(true);
  renderApp(path);

  expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server');
  api.setOffline(false);
  click('Try again');
  expect(await screen.findByRole('heading', { name: incident.title })).toBeInTheDocument();
});

test('a missing incident says so and links back to the incidents list', async () => {
  await open({}, `/${incident.projectId}/incidents/missing`);

  expect(screen.getByText(/Incident not found\./)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Back to incidents' })).toHaveAttribute('href', `/${incident.projectId}/incidents`);
});

test('a status change that failed on the server offers Try again, and the retry saves it', async () => {
  const api = await open({ status: 'open' });
  api.failNextChange(503, 'The database is unavailable.');
  click('Resolve incident');
  userEvent.click(within(screen.getByRole('form')).getByRole('button', { name: 'Resolve incident' }));

  const alert = await screen.findByRole('alertdialog');
  expect(alert).toHaveTextContent('The database is unavailable.');
  userEvent.click(within(alert).getByRole('button', { name: 'Try again' }));

  expect(await screen.findByRole('region', { name: 'Resolution' })).toBeInTheDocument();
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(current(api)?.status).toBe('resolved');
});

test('a delete that failed on the server can be retried and then shows the confirmation', async () => {
  const api = await open();
  api.failNextChange(500, 'Something went wrong. Please try again.');
  click('Delete incident');
  userEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete' }));

  userEvent.click(await screen.findByRole('button', { name: 'Try again' }));

  expect(await screen.findByRole('alertdialog', { name: /has been deleted/ })).toBeInTheDocument();
  expect(current(api)).toBeUndefined();
});

test('a refusal has no Try again button, and the page loads the incident again', async () => {
  const api = await open({ status: 'open' });
  // Someone resolved it in another tab, so this page is out of date.
  api.state.incidents = api.state.incidents.map((item) => (item.id === incident.id ? { ...item, status: 'resolved' as const } : item));
  click('Resolve incident');
  userEvent.click(within(screen.getByRole('form')).getByRole('button', { name: 'Resolve incident' }));

  const alert = await screen.findByRole('alertdialog');
  expect(within(alert).queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  userEvent.click(within(alert).getByRole('button', { name: 'Close' }));
  expect(await screen.findByRole('button', { name: 'Reopen incident' })).toBeInTheDocument();
});

test('shows the count and the time range of an automatic incident under its title', async () => {
  await open({ source: 'automatic', occurrenceCount: 48, firstSeenAt: '2026-12-01T09:30:00', lastSeenAt: '2026-12-02T09:30:00' });

  const label = screen.getByText('Occurrences');
  expect(label.nextElementSibling).toHaveTextContent('48');
  expect(screen.getByText('First Seen').parentElement).toHaveTextContent('Dec 1, 2026');
  expect(screen.getByText('Last Seen').parentElement).toHaveTextContent('Dec 2, 2026');
  expect(screen.queryByText('Reported At')).not.toBeInTheDocument();
  const title = screen.getByRole('heading', { name: incident.title });
  expect(title.compareDocumentPosition(label) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});

test('a manual incident shows when it was reported and updated instead of occurrences', async () => {
  await open();

  expect(screen.getByText('Reported At')).toBeInTheDocument();
  expect(screen.getByText('Last Updated')).toBeInTheDocument();
  for (const label of ['Occurrences', 'First Seen', 'Last Seen']) {
    expect(screen.queryByText(label)).not.toBeInTheDocument();
  }
});

test.each([
  ['manual', {}, 'Manual', 'Manual report'],
  ['automatic', { source: 'automatic', occurrenceCount: 2, firstSeenAt: '2026-12-01T09:30:00Z', lastSeenAt: '2026-12-02T09:30:00Z' }, 'Automatic', 'Automatic report'],
] as [string, Partial<Incident>, string, string][])('shows the source of a %s incident in the badge and the general information', async (_name, changes, badge, report) => {
  await open(changes);

  expect(screen.getByText(badge, { exact: true })).toBeInTheDocument();
  expect(screen.getByText(report)).toBeInTheDocument();
});

test('shows the error context of the latest event of an automatic incident', async () => {
  await open({
    source: 'automatic',
    latestEventId: 'event-1',
    latestEvent: {
      id: 'event-1',
      incidentId: incident.id,
      projectId: incident.projectId,
      type: 'error',
      message: 'Connection lost',
      service: 'users-service',
      stackTrace: 'Error: Connection lost',
      timestamp: '2026-12-26T11:34:00',
      receivedAt: '2026-12-26T11:34:01',
    },
  } as Partial<Incident>);

  const card = await screen.findByRole('region', { name: 'Error Context' });
  expect(within(card).getByText('users-service')).toBeInTheDocument();
  expect(screen.getByRole('region', { name: 'Stack Trace' })).toHaveTextContent('Error: Connection lost');
});

test('says the error context is unavailable when an automatic incident has no event', async () => {
  await open({ source: 'automatic', occurrenceCount: 1, firstSeenAt: '2026-12-01T09:30:00Z', lastSeenAt: '2026-12-01T09:30:00Z' } as Partial<Incident>);

  await screen.findByRole('heading', { name: incident.title });
  expect(screen.getByText('Error context unavailable')).toBeInTheDocument();
});

test('a manual incident has no Error Context, Stack Trace or Event History card', async () => {
  const api = await open();

  await screen.findByRole('heading', { name: incident.title });
  expect(screen.queryByRole('region', { name: 'Error Context' })).not.toBeInTheDocument();
  expect(screen.queryByRole('region', { name: 'Stack Trace' })).not.toBeInTheDocument();
  expect(screen.queryByRole('region', { name: 'Event History' })).not.toBeInTheDocument();
  expect(api.requests.filter((request) => request.path.includes('/events'))).toEqual([]);
});
