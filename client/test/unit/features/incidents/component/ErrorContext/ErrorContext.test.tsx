import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import ErrorContext from '../../../../../../src/features/incidents/component/ErrorContext/ErrorContext';
import type { IncidentEvent } from '../../../../../../src/features/incidents/types/incident.types';

// Dates without "Z" are local time, so the tests pass in every time zone.
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-26T12:00:00'));
});
afterEach(() => vi.useRealTimers());

const required: IncidentEvent = {
  id: 'event-1',
  incidentId: 'incident-1',
  projectId: 'project-1',
  type: 'error',
  message: 'Connection lost',
  timestamp: '2026-12-26T11:34:00',
  receivedAt: '2026-12-26T11:34:01',
};

const full: IncidentEvent = {
  ...required,
  errorName: 'MongoNetworkError',
  service: 'users-service',
  endpoint: '/api/users',
  method: 'GET',
  statusCode: 500,
  responseTime: 1250,
  environment: 'Production',
  appVersion: '1.2.0',
};

const fact = (label: string) => screen.getByText(label).parentElement?.textContent;

test('shows the technical details of the event', () => {
  render(<ErrorContext event={full} />);

  expect(screen.getByRole('heading', { name: 'Error Context' })).toBeInTheDocument();
  expect(screen.getByText('Latest event')).toBeInTheDocument();
  expect(fact('Error Name')).toBe('Error NameMongoNetworkError');
  expect(fact('Service')).toBe('Serviceusers-service');
  expect(fact('Endpoint')).toBe('EndpointGET/api/users');
  expect(fact('Status Code')).toBe('Status Code500 \u2014 Internal Server Error');
  expect(fact('Response Time')).toBe('Response Time1,250 ms');
  expect(fact('Environment')).toBe('EnvironmentProduction');
  expect(fact('App Version')).toBe('App Version1.2.0');
  expect(fact('Occurred At')).toBe('Occurred AtDec 26, 11:34:00');
  expect(fact('Received At')).toBe('Received AtDec 26, 11:34:01');
});

test('leaves out the fields the app did not send', () => {
  render(<ErrorContext event={required} />);

  for (const label of ['Error Name', 'Service', 'Endpoint', 'Status Code', 'Response Time', 'Environment', 'App Version']) {
    expect(screen.queryByText(label)).not.toBeInTheDocument();
  }
  expect(fact('Occurred At')).toBeDefined();
});

test('shows a response time of 0 and the year of an older event', () => {
  render(<ErrorContext event={{ ...required, responseTime: 0, timestamp: '2025-12-26T11:34:00' }} />);

  expect(fact('Response Time')).toBe('Response Time0 ms');
  expect(fact('Occurred At')).toBe('Occurred AtDec 26, 2025, 11:34:00');
});

test.each([null, undefined])('says the context is unavailable when the event is %s', (event) => {
  render(<ErrorContext event={event} />);

  expect(screen.getByRole('heading', { name: 'Error Context' })).toBeInTheDocument();
  expect(screen.getByText('Error context unavailable')).toBeInTheDocument();
  expect(screen.getByText('Technical details are not available for this incident.')).toBeInTheDocument();
  expect(screen.queryByText('Latest event')).not.toBeInTheDocument();
});

test('inside Event History it hides the environment and the Latest event label', () => {
  render(<ErrorContext event={full} isHistory />);

  expect(screen.queryByText('Environment')).not.toBeInTheDocument();
  expect(screen.queryByText('Production')).not.toBeInTheDocument();
  expect(screen.queryByText('Latest event')).not.toBeInTheDocument();
  expect(fact('Service')).toBe('Serviceusers-service');
});
