import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { renderApp } from '../../../renderApp';
import { installFakeApi, seedIncidents } from '../../../fakeApi';
import type { IncidentDetails, IncidentEvent } from '../../../../src/features/incidents/types/incident.types';

const event = (id: string, message: string, receivedAt: string): IncidentEvent => ({
  id, incidentId: 'incident-001', projectId: 'project-001', type: 'error', message, timestamp: receivedAt, receivedAt,
});

test('a new event updates the count, status and Event History with no refresh', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  try {
    const first = event('event-1', 'First failure', '2026-12-26T10:00:00.000Z');
    const second = event('event-2', 'Second failure', '2026-12-26T11:00:00.000Z');
    const incident: IncidentDetails = {
      ...seedIncidents()[0], source: 'automatic', status: 'resolved', resolvedAt: '2026-12-26T10:30:00.000Z',
      occurrenceCount: 41, firstSeenAt: first.receivedAt, lastSeenAt: first.receivedAt, latestEventId: first.id, latestEvent: first,
    };
    const api = installFakeApi({ incidents: [incident], incidentEvents: [first] });
    renderApp(`/${incident.projectId}/incidents/${incident.id}`);
    const history = await screen.findByRole('region', { name: 'Event History' });
    await within(history).findByText('First failure');
    expect(screen.getByText('41')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reopen incident' })).toBeInTheDocument();

    // What the server does when the same error comes back.
    api.state.incidentEvents.push(second);
    api.state.incidents[0] = {
      ...incident, status: 'open', resolvedAt: undefined, occurrenceCount: 42, lastSeenAt: second.receivedAt, latestEventId: second.id, latestEvent: second,
    };
    await act(async () => { await vi.advanceTimersByTimeAsync(5_100); });

    expect(await screen.findByText('42')).toBeInTheDocument();
    expect(await within(history).findByText('Second failure')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Reopen incident' })).not.toBeInTheDocument());
  } finally {
    vi.useRealTimers();
  }
});

test('an event the user opened stays open when a new event arrives', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  try {
    const first = { ...event('event-1', 'First failure', '2026-12-26T10:00:00.000Z'), service: 'users-service' };
    const second = { ...event('event-2', 'Second failure', '2026-12-26T11:00:00.000Z'), service: 'orders-service' };
    const incident: IncidentDetails = { ...seedIncidents()[0], source: 'automatic', occurrenceCount: 1, latestEvent: null };
    const api = installFakeApi({ incidents: [incident], incidentEvents: [first] });
    renderApp(`/${incident.projectId}/incidents/${incident.id}`);
    const history = await screen.findByRole('region', { name: 'Event History' });
    userEvent.click(await within(history).findByRole('button', { name: /First failure/ }));

    api.state.incidentEvents.push(second);
    await act(async () => { await vi.advanceTimersByTimeAsync(5_100); });

    expect(await within(history).findByRole('button', { name: /Second failure/ })).toHaveAttribute('aria-expanded', 'false');
    expect(within(history).getByRole('button', { name: /First failure/ })).toHaveAttribute('aria-expanded', 'true');
    expect(within(history).getByText('users-service')).toBeInTheDocument();
    expect(within(history).queryByText('orders-service')).not.toBeInTheDocument();
  } finally {
    vi.useRealTimers();
  }
});

test('without a stack trace the main card says so, and the opened event has no Stack Trace card', async () => {
  const only = event('event-1', 'First failure', '2026-12-26T10:00:00.000Z');
  const incident: IncidentDetails = { ...seedIncidents()[0], source: 'automatic', occurrenceCount: 1, latestEventId: only.id, latestEvent: only };
  installFakeApi({ incidents: [incident], incidentEvents: [only] });
  renderApp(`/${incident.projectId}/incidents/${incident.id}`);
  const history = await screen.findByRole('region', { name: 'Event History' });
  userEvent.click(await within(history).findByRole('button', { name: /First failure/ }));

  expect(within(history).getByRole('region', { name: 'Error Context' })).toBeInTheDocument();
  // Only the main card is left.
  const card = screen.getByRole('region', { name: 'Stack Trace' });
  expect(history).not.toContainElement(card);
  expect(card).toHaveTextContent('No stack trace available');
  expect(within(card).getByText('Latest event')).toBeInTheDocument();
});
