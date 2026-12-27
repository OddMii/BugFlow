import { act, screen, waitFor, within } from '@testing-library/react';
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
