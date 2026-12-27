import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import IncidentEventItem from '../../../../../../src/features/incidents/component/IncidentEventItem/IncidentEventItem';
import type { IncidentEvent } from '../../../../../../src/features/incidents/types/incident.types';

const receivedAt = new Date(2026, 11, 26, 11, 34, 1).toISOString();
const minimal: IncidentEvent = {
  id: 'event-048', incidentId: 'incident-001', projectId: 'project-001', type: 'error', message: 'Database connection failed',
  timestamp: receivedAt, receivedAt,
};
const stackTrace = 'MongoNetworkError: Database connection failed\n  at connectDB (database.ts:24:11)';
const values = () => screen.getAllByRole('definition').map((item) => item.textContent);

const open = (event: IncidentEvent, isExpanded = true, onToggle = vi.fn()) =>
  render(<ul><IncidentEventItem event={event} isExpanded={isExpanded} onToggle={onToggle} /></ul>);

test('closed, shows only the row and asks to be opened when clicked', () => {
  const onToggle = vi.fn();
  open({ ...minimal, method: 'GET', endpoint: '/api/users', environment: 'Production', statusCode: 500 }, false, onToggle);

  const row = screen.getByRole('button');
  expect(row).toHaveTextContent(/Database connection failed.*GET \/api\/users · Dec 26, (2026, )?11:34.*500/);
  expect(row).not.toHaveTextContent('Production');
  expect(row).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByRole('region')).not.toBeInTheDocument();

  userEvent.click(row);
  expect(onToggle).toHaveBeenCalledTimes(1);
});

test('open, shows the error context and stack trace of this event', () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.assign(navigator, { clipboard: { writeText } });
  open({ ...minimal, errorName: 'MongoNetworkError', service: 'users-service', environment: 'Production', responseTime: 1237, appVersion: '1.2.0', stackTrace });

  expect(screen.getByText('Event ID: event-048')).toBeInTheDocument();
  expect(screen.getByRole('region', { name: 'Error Context' })).toBeInTheDocument();
  expect(screen.queryByText('Latest event')).not.toBeInTheDocument();
  expect(values().slice(0, 5)).toEqual(['MongoNetworkError', 'users-service', '1,237 ms', '1.2.0', expect.any(String)]);
  expect(screen.queryByText('Environment')).not.toBeInTheDocument();
  expect(screen.getByLabelText('Stack trace text').textContent).toBe(`${stackTrace}\n`);

  userEvent.click(screen.getByRole('button', { name: 'Copy stack trace' }));
  expect(writeText).toHaveBeenCalledWith(stackTrace);
});

test('leaves out what the app did not send, and never an environment', () => {
  open(minimal);

  // Occurred At, Received At.
  expect(values()).toHaveLength(2);
  expect(screen.queryByText('Environment')).not.toBeInTheDocument();
});

test.each([undefined, '', '  \n '])('hides the Stack Trace card when the stack trace is %j', (missing) => {
  open({ ...minimal, stackTrace: missing });

  expect(screen.getByRole('region', { name: 'Error Context' })).toBeInTheDocument();
  expect(screen.queryByRole('region', { name: 'Stack Trace' })).not.toBeInTheDocument();
  expect(screen.queryByText('No stack trace available')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Copy stack trace' })).not.toBeInTheDocument();
});

test('shows a response time of 0', () => {
  open({ ...minimal, responseTime: 0 });

  expect(screen.getByText('0 ms')).toBeInTheDocument();
});

test('two open events do not share element ids', () => {
  const { container } = render(
    <ul>
      {['event-1', 'event-2'].map((id) => <IncidentEventItem key={id} event={{ ...minimal, id, stackTrace }} isExpanded onToggle={vi.fn()} />)}
    </ul>,
  );

  const ids = Array.from(container.querySelectorAll('[id]'), (element) => element.id);
  expect(new Set(ids).size).toBe(ids.length);
});
