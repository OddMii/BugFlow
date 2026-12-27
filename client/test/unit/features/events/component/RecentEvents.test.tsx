import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, expect, test, vi } from 'vitest';
import RecentEvents from '../../../../../src/features/events/component/RecentEvents/RecentEvents';
import * as eventsApi from '../../../../../src/features/events/api/eventsApi';
import type { ProjectEvent } from '../../../../../src/features/events/types/event.types';
import { ApiError } from '../../../../../src/api/apiClient';
import { createQueryWrapper } from '../../../../queryWrapper';

vi.mock('../../../../../src/features/events/api/eventsApi');
const listEvents = vi.mocked(eventsApi.listRecentEvents);

const event = (id: string, overrides: Partial<ProjectEvent> = {}): ProjectEvent => ({
  id, projectId: 'p1', type: 'error', message: `Message ${id}`, timestamp: new Date().toISOString(), receivedAt: new Date().toISOString(), ...overrides,
});
const CurrentPath = () => <p>{useLocation().pathname}</p>;
const renderEvents = () =>
  render(
    <MemoryRouter>
      <Routes>
        <Route path="/" element={<RecentEvents projectId="p1" />} />
        <Route path="*" element={<CurrentPath />} />
      </Routes>
    </MemoryRouter>,
    { wrapper: createQueryWrapper() },
  );

beforeEach(() => {
  listEvents.mockReset();
});

test('shows a skeleton while events load', () => {
  listEvents.mockReturnValue(new Promise(() => {}));
  renderEvents();
  expect(screen.getByText('Loading…')).toBeInTheDocument();
  // Only a skeleton is marked as busy; the plain text is not.
  expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
});

test('empty: explains how an event will appear', async () => {
  listEvents.mockResolvedValue([]);
  renderEvents();
  expect(await screen.findByText(/No events yet/)).toBeInTheDocument();
});

test('success: lists events with the environment (when sent), the time and the header text', async () => {
  listEvents.mockResolvedValue([
    event('1', { environment: 'Production', service: 'api' }),
    event('2', { environment: 'Staging' }),
    event('3'),
  ]);
  renderEvents();
  expect(await screen.findByText('Message 1')).toBeInTheDocument();
  const rows = screen.getAllByRole('listitem');
  expect(rows[0]).toHaveTextContent(/Production · /);
  expect(rows[1]).toHaveTextContent(/Staging · /);
  expect(rows[2]).not.toHaveTextContent('·');
  expect(screen.getByText('Last 5 events')).toBeInTheDocument();
  expect(screen.getAllByText('Received')).toHaveLength(3);
});

test('clicking an event opens its own incident', async () => {
  listEvents.mockResolvedValue([event('1', { incidentId: 'i1', incidentNumber: 1 }), event('2', { incidentId: 'i2', incidentNumber: 12 })]);
  renderEvents();
  await userEvent.click(await screen.findByRole('link', { name: 'BUG-012' }));
  expect(await screen.findByText('/p1/incidents/i2')).toBeInTheDocument();
});

test('an event without an incident says Not linked and is not a link', async () => {
  listEvents.mockResolvedValue([event('1')]);
  renderEvents();
  expect(await screen.findByText('Message 1')).toBeInTheDocument();
  expect(screen.getByText('Not linked')).toBeInTheDocument();
  expect(screen.queryByRole('link')).not.toBeInTheDocument();
});

test('error: shows the message, and Try again loads the events', async () => {
  listEvents.mockRejectedValueOnce(new ApiError('Cannot reach the server', 0));
  renderEvents();
  expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server');

  listEvents.mockResolvedValue([event('1')]);
  userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByText('Message 1')).toBeInTheDocument();
});
