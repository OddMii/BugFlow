import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test, vi } from 'vitest';
import RecentEvents from '../../../../../src/features/events/component/RecentEvents/RecentEvents';
import * as eventsApi from '../../../../../src/features/events/api/eventsApi';
import type { ProjectEvent } from '../../../../../src/features/events/types/event.types';
import { ApiError } from '../../../../../src/api/apiClient';
import { createQueryWrapper } from '../../../../queryWrapper';

vi.mock('../../../../../src/features/events/api/eventsApi');
const listEvents = vi.mocked(eventsApi.listRecentEvents);
const getStats = vi.mocked(eventsApi.getEventStats);

const event = (id: string, overrides: Partial<ProjectEvent> = {}): ProjectEvent => ({
  id, projectId: 'p1', type: 'error', message: `Message ${id}`, timestamp: new Date().toISOString(), receivedAt: new Date().toISOString(), ...overrides,
});
const renderEvents = () => render(<RecentEvents projectId="p1" />, { wrapper: createQueryWrapper() });

beforeEach(() => {
  listEvents.mockReset();
  getStats.mockReset();
  getStats.mockResolvedValue({ totalEvents: 0, lastEventReceivedAt: null, activeApiKeys: 1, connectionStatus: 'awaiting_first_event' });
});

test('shows a skeleton while events load', () => {
  listEvents.mockReturnValue(new Promise(() => {}));
  renderEvents();
  expect(screen.getByText('Loading…')).toBeInTheDocument();
  // Only a skeleton is marked as busy; the plain text is not.
  expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
});

test('empty: explains how an event will appear, with the status badge', async () => {
  listEvents.mockResolvedValue([]);
  renderEvents();
  expect(await screen.findByText(/No events yet/)).toBeInTheDocument();
  expect(screen.getByText('Awaiting first event')).toBeInTheDocument();
});

test('success: lists events with environment and service, leaving out the missing ones', async () => {
  listEvents.mockResolvedValue([
    event('1', { environment: 'Production', service: 'api' }),
    event('2', { environment: 'Staging' }),
    event('3'),
  ]);
  renderEvents();
  expect(await screen.findByText('Message 1')).toBeInTheDocument();
  expect(screen.getByText('Production · api')).toBeInTheDocument();
  expect(screen.getByText('Staging')).toBeInTheDocument();
  expect(screen.getAllByText('Received')).toHaveLength(3);
});

test('error: shows the message, and Try again loads the events', async () => {
  listEvents.mockRejectedValueOnce(new ApiError('Cannot reach the server', 0));
  renderEvents();
  expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server');

  listEvents.mockResolvedValue([event('1')]);
  userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByText('Message 1')).toBeInTheDocument();
});

test('Refresh asks the server again and shows a new event', async () => {
  listEvents.mockResolvedValueOnce([]);
  renderEvents();
  await screen.findByText(/No events yet/);

  listEvents.mockResolvedValue([event('9')]);
  userEvent.click(screen.getByRole('button', { name: 'Refresh' }));
  expect(await screen.findByText('Message 9')).toBeInTheDocument();
});
