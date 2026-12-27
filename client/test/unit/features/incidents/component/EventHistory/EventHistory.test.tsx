import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import EventHistory from '../../../../../../src/features/incidents/component/EventHistory/EventHistory';
import type { IncidentEvent } from '../../../../../../src/features/incidents/types/incident.types';
import { installFakeApi } from '../../../../../fakeApi';
import { createQueryWrapper } from '../../../../../queryWrapper';

const createEvents = (count: number): IncidentEvent[] =>
  Array.from({ length: count }, (_, index) => {
    const receivedAt = new Date(2026, 11, 26, 10, index).toISOString();
    return {
      id: `event-${index + 1}`, incidentId: 'incident-001', projectId: 'project-001', type: 'error', message: `Failure ${index + 1}`,
      method: 'GET', endpoint: '/api/users', statusCode: 500, service: `service-${index + 1}`, timestamp: receivedAt, receivedAt,
    };
  });

const open = (incidentEvents: IncidentEvent[]) => {
  const api = installFakeApi({ incidentEvents });
  render(<EventHistory incidentId="incident-001" />, { wrapper: createQueryWrapper() });
  return api;
};
// Only the event rows: an open event has buttons of its own.
const getRows = () => within(screen.getByRole('list', { name: 'Events' })).getAllByRole('button', { name: /Failure/ });
const getButton = (name: string) => screen.getByRole('button', { name });

test('shows the newest events with their time, request and status code', async () => {
  const api = open(createEvents(48));

  expect(await screen.findByText('Showing 1–10 of 48 events')).toBeInTheDocument();
  // The total next to the title.
  expect(screen.getByText('48')).toBeInTheDocument();
  expect(getRows()).toHaveLength(10);
  expect(getRows()[0]).toHaveTextContent(/Failure 48.*GET \/api\/users · Dec 26, (2026, )?10:47.*500/);
  expect(screen.getByText('Page 1 of 5')).toBeInTheDocument();
  expect(getButton('Previous')).toBeDisabled();
  expect(api.requests[0]?.path).toBe('/api/incidents/incident-001/events?page=1&limit=10&sort=newest');
});

test('moves between the pages up to the last one', async () => {
  open(createEvents(12));
  await screen.findByText('Page 1 of 2');

  userEvent.click(getButton('Next'));
  expect(await screen.findByText('Showing 11–12 of 12 events')).toBeInTheDocument();
  expect(getRows()).toHaveLength(2);
  expect(getButton('Next')).toBeDisabled();

  userEvent.click(getButton('Previous'));
  expect(await screen.findByText('Page 1 of 2')).toBeInTheDocument();
});

test('changing the sort goes back to page 1', async () => {
  const api = open(createEvents(12));
  await screen.findByText('Page 1 of 2');
  userEvent.click(getButton('Next'));
  await screen.findByText('Page 2 of 2');

  userEvent.click(getButton('Sort events: Newest first'));
  userEvent.click(screen.getByRole('option', { name: 'Oldest first' }));

  expect(await screen.findByText('Page 1 of 2')).toBeInTheDocument();
  expect(within(getRows()[0]).getByText('Failure 1')).toBeInTheDocument();
  expect(api.requests.at(-1)?.path).toContain('page=1&limit=10&sort=oldest');
});

test('several events can be open at once, each with its own data', async () => {
  open(createEvents(3));
  await screen.findByText('Showing 1–3 of 3 events');
  expect(screen.queryByText('service-3')).not.toBeInTheDocument();

  userEvent.click(getRows()[0]);
  userEvent.click(getRows()[1]);
  expect(screen.getByText('service-3')).toBeInTheDocument();
  expect(screen.getByText('service-2')).toBeInTheDocument();
  expect(getRows()[0]).toHaveAttribute('aria-expanded', 'true');

  userEvent.click(getRows()[0]);
  expect(screen.queryByText('service-3')).not.toBeInTheDocument();
  expect(screen.getByText('service-2')).toBeInTheDocument();
});

test('leaves out what the app did not send', async () => {
  const [event] = createEvents(1);
  open([{ ...event, method: undefined, endpoint: undefined, statusCode: undefined }]);
  await screen.findByText('Showing 1–1 of 1 events');

  expect(getRows()[0]).not.toHaveTextContent('·');
  expect(getRows()[0]).not.toHaveTextContent('undefined');
});

test('says when there are no events', async () => {
  open([]);

  expect(await screen.findByText('No events yet')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Next' })).not.toBeInTheDocument();
});

test('a failed load can be tried again', async () => {
  const api = installFakeApi({ incidentEvents: createEvents(1) });
  api.setOffline(true);
  render(<EventHistory incidentId="incident-001" />, { wrapper: createQueryWrapper() });
  expect(await screen.findByRole('alert')).toHaveTextContent('Failed to load events');

  api.setOffline(false);
  userEvent.click(getButton('Retry'));
  expect(await screen.findByText('Failure 1')).toBeInTheDocument();
});

test('shows a skeleton while the events load', async () => {
  open(createEvents(1));

  expect(screen.getByRole('status')).toHaveTextContent('Loading events…');
  expect(await screen.findByText('Failure 1')).toBeInTheDocument();
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
});

test('while the next page loads, the events stay and the page buttons are disabled', async () => {
  open(createEvents(12));
  await screen.findByText('Page 1 of 2');

  userEvent.click(getButton('Next'));

  expect(screen.getByText('Failure 12')).toBeInTheDocument();
  expect(getButton('Next')).toBeDisabled();
  expect(getButton('Previous')).toBeDisabled();
  expect(await screen.findByText('Page 2 of 2')).toBeInTheDocument();
  expect(getButton('Previous')).toBeEnabled();
});

test('a page that failed to load can be tried again and is the page that was asked for', async () => {
  const api = open(createEvents(12));
  await screen.findByText('Page 1 of 2');

  api.setOffline(true);
  userEvent.click(getButton('Next'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Failed to load events');

  api.setOffline(false);
  userEvent.click(getButton('Retry'));
  expect(await screen.findByText('Page 2 of 2')).toBeInTheDocument();
  expect(getRows()).toHaveLength(2);
});
