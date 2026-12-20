import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test } from 'vitest';
import incidents from '../../../../src/features/incidents/data/incidents.json';
import { renderApp } from '../../../renderApp';

const [incident] = incidents;
const path = `/${incident.projectId}/incidents/${incident.id}`;
const stored = (): { id: string; title: string; createdAt: string }[] =>
  JSON.parse(window.localStorage.getItem('bugflow.incidents') ?? '[]');
const click = (name: string) => userEvent.click(screen.getByRole('button', { name }));

beforeEach(() => window.localStorage.clear());

test('editing opens a filled form and saves the changes', () => {
  renderApp(path);
  click('Edit incident');
  const form = screen.getByRole('dialog', { name: 'Edit Bug' });
  const title = within(form).getByRole('textbox', { name: 'Bug title *' });
  expect(title).toHaveValue(incident.title);
  expect(within(form).getByRole('textbox', { name: 'Description *' })).toHaveValue(incident.description);
  expect(within(form).getByRole('combobox', { name: 'Severity *' })).toHaveValue(incident.severity);

  userEvent.clear(title);
  userEvent.type(title, 'Renamed bug');
  click('Save changes');

  expect(screen.getByRole('alertdialog', { name: /"Renamed bug" has been edited/ })).toBeInTheDocument();
  click('Confirm');
  expect(screen.getByRole('heading', { name: 'Renamed bug' })).toBeInTheDocument();
  expect(stored()).toHaveLength(incidents.length);
  expect(stored().find((item) => item.id === incident.id)).toMatchObject({
    title: 'Renamed bug',
    createdAt: incident.createdAt,
  });
});

test('an invalid edit shows an error and saves nothing', () => {
  renderApp(path);
  click('Edit incident');
  userEvent.clear(screen.getByRole('textbox', { name: 'Bug title *' }));
  click('Save changes');

  expect(screen.getByText('Title must be 2-120 characters.')).toBeInTheDocument();
  expect(window.localStorage.getItem('bugflow.incidents')).toBeNull();
});

test('closing the edit form keeps the incident as it was', () => {
  renderApp(path);
  click('Edit incident');
  userEvent.type(screen.getByRole('textbox', { name: 'Bug title *' }), ' changed');
  click('Close');

  expect(screen.getByRole('heading', { name: incident.title })).toBeInTheDocument();
  click('Edit incident');
  expect(screen.getByRole('textbox', { name: 'Bug title *' })).toHaveValue(incident.title);
});

test('cancelling a delete keeps the incident', () => {
  renderApp(path);
  click('Delete incident');
  click('Cancel');

  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(screen.getByRole('heading', { name: incident.title })).toBeInTheDocument();
});

test('a confirmed delete removes the incident and returns to the list', () => {
  renderApp(path);
  click('Delete incident');
  click('Delete');

  expect(screen.getByRole('alertdialog', { name: /has been deleted/ })).toBeInTheDocument();
  expect(screen.queryByText('Incident not found.')).not.toBeInTheDocument();
  expect(stored().some((item) => item.id === incident.id)).toBe(false);

  click('Confirm');
  expect(screen.getByRole('heading', { name: 'Incidents' })).toBeInTheDocument();
  expect(screen.queryByText(incident.title)).not.toBeInTheDocument();
});

test('deleting an incident does not renumber the others', () => {
  const projectIncidents = incidents.filter((item) => item.projectId === incident.projectId);
  const oldest = [...projectIncidents].sort((first, second) => first.createdAt.localeCompare(second.createdAt))[0];
  renderApp(`/${oldest.projectId}/incidents/${oldest.id}`);
  click('Delete incident');
  click('Delete');
  click('Confirm');

  expect(screen.getByRole('link', { name: /BUG-002/ })).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /BUG-001/ })).not.toBeInTheDocument();
});

test('incidents saved without a number keep the one they were shown with', () => {
  const old = incidents.map(({ number, ...item }) => item);
  window.localStorage.setItem('bugflow.incidents', JSON.stringify(old));
  renderApp(path);
  click('Delete incident');
  click('Delete');
  click('Confirm');

  expect(screen.getByRole('link', { name: /BUG-002/ })).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /BUG-001/ })).not.toBeInTheDocument();
});

test('the number of a deleted incident is not given to a new one', () => {
  const newest = incidents.find((item) => item.projectId === incident.projectId && item.number === 2);
  renderApp(`/${incident.projectId}/incidents/${newest?.id}`);
  click('Delete incident');
  click('Delete');
  click('Confirm');

  click('Report Bug +');
  userEvent.type(screen.getByRole('textbox', { name: 'Bug title *' }), 'Another bug');
  userEvent.type(screen.getByRole('textbox', { name: 'Description *' }), 'It broke.');
  click('Submit report');

  expect(screen.getByRole('link', { name: /BUG-003 Another bug/ })).toBeInTheDocument();
});

test('an incident of a deleted environment shows Unknown and is saved without one', () => {
  window.localStorage.setItem(
    'bugflow.incidents',
    JSON.stringify([{ ...incident, environmentId: 'env-deleted' }]),
  );
  renderApp(path);
  expect(screen.getByText('Unknown / Not specified')).toBeInTheDocument();

  click('Edit incident');
  expect(screen.getByRole('combobox', { name: 'Environment' })).toHaveValue('');
  click('Save changes');

  expect(stored()).toEqual([expect.objectContaining({ id: incident.id, environmentId: null })]);
});

test.each(['open', 'investigating', 'resolved'])('shows the current status %s once', (status) => {
  window.localStorage.setItem('bugflow.incidents', JSON.stringify([{ ...incident, status }]));
  renderApp(path);

  expect(screen.getByText(new RegExp(`^${status}$`, 'i'))).toHaveTextContent(status);
  if (status !== 'open') expect(screen.queryByText(/^open$/i)).not.toBeInTheDocument();
});

const storeIncident = (changes: object) =>
  window.localStorage.setItem('bugflow.incidents', JSON.stringify([{ ...incident, ...changes }]));

test.each(['open', 'investigating'])('resolving an %s incident with a note shows the resolution', (status) => {
  storeIncident({ status });
  renderApp(path);
  expect(screen.queryByRole('region', { name: 'Resolution' })).not.toBeInTheDocument();

  click('Resolve incident');
  const form = screen.getByRole('form', { name: 'Resolve incident' });
  const note = within(form).getByRole('textbox', { name: 'Resolution note (optional)' });
  expect(note).toHaveFocus();
  userEvent.type(note, '  Fixed the endpoint.  ');
  userEvent.click(within(form).getByRole('button', { name: 'Resolve incident' }));

  const resolution = screen.getByRole('region', { name: 'Resolution' });
  expect(within(resolution).getByText('Fixed the endpoint.')).toBeInTheDocument();
  expect(within(resolution).getByText(/^Resolved on /)).toBeInTheDocument();
  expect(screen.getByText(/^resolved$/i)).toBeInTheDocument();
  expect(screen.queryByRole('form')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Resolve incident' })).not.toBeInTheDocument();
  expect(stored()).toEqual([
    expect.objectContaining({
      status: 'resolved',
      resolutionNote: 'Fixed the endpoint.',
      statusHistory: expect.arrayContaining([expect.objectContaining({ previousStatus: status, newStatus: 'resolved' })]),
    }),
  ]);
});

test('an incident can be resolved without a note', () => {
  storeIncident({ status: 'open' });
  renderApp(path);
  click('Resolve incident');
  userEvent.click(within(screen.getByRole('form')).getByRole('button', { name: 'Resolve incident' }));

  expect(screen.getByRole('region', { name: 'Resolution' })).toBeInTheDocument();
  expect(screen.queryByText('Resolution note')).not.toBeInTheDocument();
});

test.each(['Cancel', 'Close'])('%s on the resolve card changes nothing and drops the note', (button) => {
  storeIncident({ status: 'open' });
  renderApp(path);
  click('Resolve incident');
  userEvent.type(screen.getByRole('textbox', { name: 'Resolution note (optional)' }), 'Draft');
  click(button);

  expect(screen.queryByRole('form')).not.toBeInTheDocument();
  expect(stored()).toEqual([expect.objectContaining({ status: 'open' })]);
  click('Resolve incident');
  expect(screen.getByRole('textbox', { name: 'Resolution note (optional)' })).toHaveValue('');
});

test('the resolution note is limited to 500 characters', () => {
  storeIncident({ status: 'open' });
  renderApp(path);
  click('Resolve incident');

  expect(screen.getByRole('textbox', { name: 'Resolution note (optional)' })).toHaveAttribute('maxlength', '500');
  expect(screen.getByText('0/500')).toBeInTheDocument();
});

const resolved = { status: 'resolved', resolutionNote: 'Patched.', resolvedAt: '2026-12-20T10:30:00.000Z' };

test('a resolved incident offers Reopen instead of Edit and Resolve', () => {
  storeIncident(resolved);
  renderApp(path);

  expect(screen.getByRole('button', { name: 'Reopen incident' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Edit incident' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Resolve incident' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Delete incident' })).toBeInTheDocument();
});

test.each(['open', 'investigating'])('an %s incident cannot be reopened', (status) => {
  storeIncident({ status });
  renderApp(path);

  expect(screen.queryByRole('button', { name: 'Reopen incident' })).not.toBeInTheDocument();
});

test('reopening sets the status to open and removes the resolution', () => {
  storeIncident(resolved);
  renderApp(path);
  click('Reopen incident');

  expect(screen.getByText(/^open$/i)).toBeInTheDocument();
  expect(screen.queryByRole('region', { name: 'Resolution' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Reopen incident' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Edit incident' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Resolve incident' })).toBeInTheDocument();
  expect(screen.queryByRole('form')).not.toBeInTheDocument();
  expect(stored()).toEqual([
    expect.objectContaining({
      status: 'open',
      statusHistory: [expect.objectContaining({ previousStatus: 'resolved', newStatus: 'open' })],
    }),
  ]);
  expect(stored()[0]).not.toHaveProperty('resolutionNote');
  expect(stored()[0]).not.toHaveProperty('resolvedAt');
});

test('the status can be changed to investigating and back, and is saved', () => {
  storeIncident({ status: 'open' });
  renderApp(path);
  click('Status: open');
  userEvent.click(screen.getByRole('menuitemradio', { name: 'investigating' }));
  click('Status: investigating');
  userEvent.click(screen.getByRole('menuitemradio', { name: 'open' }));

  expect(screen.getByRole('button', { name: 'Status: open' })).toBeInTheDocument();
  expect(stored()).toEqual([
    expect.objectContaining({
      status: 'open',
      statusHistory: [
        expect.objectContaining({ previousStatus: 'open', newStatus: 'investigating' }),
        expect.objectContaining({ previousStatus: 'investigating', newStatus: 'open' }),
      ],
    }),
  ]);
});

test('a resolved incident has no status dropdown', () => {
  storeIncident(resolved);
  renderApp(path);

  expect(screen.queryByRole('button', { name: /^Status:/ })).not.toBeInTheDocument();
});

test('the breadcrumb leads from the projects through the project and its incidents to the bug number', () => {
  renderApp(path);
  const breadcrumb = screen.getByRole('navigation', { name: 'Breadcrumb' });
  expect(within(breadcrumb).getByRole('link', { name: 'Projects' })).toHaveAttribute('href', '/');
  expect(within(breadcrumb).getAllByRole('link')[1]).toHaveAttribute('href', `/${incident.projectId}`);
  expect(within(breadcrumb).getByRole('link', { name: 'Incidents' })).toHaveAttribute('href', `/${incident.projectId}/incidents`);
  expect(within(breadcrumb).getByText(/^BUG-\d{3}$/)).toHaveAttribute('aria-current', 'page');
});

test('the breadcrumb of a missing incident ends at the incidents list', () => {
  renderApp(`/${incident.projectId}/incidents/missing`);
  const breadcrumb = screen.getByRole('navigation', { name: 'Breadcrumb' });
  expect(within(breadcrumb).getAllByRole('link')).toHaveLength(3);
  expect(within(breadcrumb).queryByText(/BUG-/)).not.toBeInTheDocument();
});
