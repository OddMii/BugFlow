import { expect, test } from 'vitest';
import { isEventStats, isProjectEventList } from '../../../../../src/features/events/utils/isEvent';

const event = { id: 'e1', projectId: 'p1', type: 'error', message: 'Boom', timestamp: '2026-01-01T00:00:00.000Z', receivedAt: '2026-01-01T00:00:00.000Z' };

test('accepts events with or without an environment and rejects wrong shapes', () => {
  expect(isProjectEventList([event, { ...event, environment: 'production' }])).toBe(true);
  expect(isProjectEventList([{ ...event, service: 'checkout-api' }])).toBe(true);
  expect(isProjectEventList([{ ...event, service: 5 }])).toBe(false);
  expect(isProjectEventList([{ ...event, incidentId: 'i1', incidentNumber: 1 }])).toBe(true);
  expect(isProjectEventList([{ ...event, incidentNumber: '1' }])).toBe(false);
  expect(isProjectEventList([{ ...event, incidentId: null }])).toBe(false);
  expect(isProjectEventList([{ ...event, message: 5 }])).toBe(false);
  expect(isProjectEventList({})).toBe(false);
});

test('checks the stats answer', () => {
  const stats = { totalEvents: 1, lastEventReceivedAt: null, activeApiKeys: 1, connectionStatus: 'awaiting_first_event' };
  expect(isEventStats(stats)).toBe(true);
  expect(isEventStats({ ...stats, connectionStatus: 'offline' })).toBe(true);
  expect(isEventStats({ ...stats, connectionStatus: 'inactive' })).toBe(false);
  expect(isEventStats({ ...stats, totalEvents: '1' })).toBe(false);
});
