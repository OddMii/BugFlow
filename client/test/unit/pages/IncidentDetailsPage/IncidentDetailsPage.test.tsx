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
