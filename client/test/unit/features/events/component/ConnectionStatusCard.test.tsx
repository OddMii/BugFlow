import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test, vi } from 'vitest';
import ConnectionStatusCard from '../../../../../src/features/events/component/ConnectionStatusCard/ConnectionStatusCard';
import * as eventsApi from '../../../../../src/features/events/api/eventsApi';
import type { EventStats } from '../../../../../src/features/events/types/event.types';
import { ApiError } from '../../../../../src/api/apiClient';
import { createQueryWrapper } from '../../../../queryWrapper';

vi.mock('../../../../../src/features/events/api/eventsApi');
const getStats = vi.mocked(eventsApi.getEventStats);

const stats = (overrides: Partial<EventStats> = {}): EventStats => ({
  totalEvents: 12, lastEventReceivedAt: new Date().toISOString(), activeApiKeys: 2, connectionStatus: 'connected', ...overrides,
});
const renderCard = () => render(<ConnectionStatusCard projectId="p1" />, { wrapper: createQueryWrapper() });

beforeEach(() => {
  getStats.mockReset();
});

test('shows a skeleton while the stats load', () => {
  getStats.mockReturnValue(new Promise(() => {}));
  renderCard();
  expect(screen.getByText('Loading…')).toBeInTheDocument();
  // Only a skeleton is marked as busy; the plain text is not.
  expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
});

test('success: shows the three numbers, the badge and the hint', async () => {
  getStats.mockResolvedValue(stats());
  renderCard();
  expect(await screen.findByText('Connected')).toBeInTheDocument();
  expect(screen.getByText('Active API Keys').nextSibling).toHaveTextContent('2');
  expect(screen.getByText('Events Received').nextSibling).toHaveTextContent('12');
  expect(screen.getByText('Last Event').nextSibling).toHaveTextContent(/just now|ago/);
  expect(screen.getByText(/may not be running right now/)).toBeInTheDocument();
});

test('with no event yet it says "No events yet" and shows no hint', async () => {
  getStats.mockResolvedValue(stats({ totalEvents: 0, lastEventReceivedAt: null, connectionStatus: 'awaiting_first_event' }));
  renderCard();
  expect(await screen.findByText('Awaiting first event')).toBeInTheDocument();
  expect(screen.getByText('No events yet')).toBeInTheDocument();
  expect(screen.queryByText(/may not be running/)).not.toBeInTheDocument();
});

test('shows Offline when there is no active key', async () => {
  getStats.mockResolvedValue(stats({ activeApiKeys: 0, connectionStatus: 'offline' }));
  renderCard();
  expect(await screen.findByText('Offline')).toBeInTheDocument();
});

test('error: shows the message, and Try again loads the stats', async () => {
  getStats.mockRejectedValueOnce(new ApiError('Server error', 500));
  renderCard();
  expect(await screen.findByRole('alert')).toHaveTextContent('Server error');

  getStats.mockResolvedValue(stats());
  userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByText('Connected')).toBeInTheDocument();
});
