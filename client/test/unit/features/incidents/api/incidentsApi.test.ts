import { expect, test } from 'vitest';
import { changeIncidentStatus, getIncident, listIncidentEvents, listIncidents, toIncidentFields } from '../../../../../src/features/incidents/api/incidentsApi';
import type { Incident } from '../../../../../src/features/incidents/types/incident.types';
import { installFakeApi, seedIncidents } from '../../../../fakeApi';

const draft = {
  title: '  Checkout fails ',
  description: ' It breaks. ',
  category: 'Logic',
  severity: 'High',
  environmentId: null,
  stepsToReproduce: '   ',
  expectedBehavior: undefined,
  actualBehavior: 'Nothing happens',
  affectedUrl: undefined,
} as const;

test('trims the text and sends an empty text for every optional field that is empty', () => {
  expect(toIncidentFields(draft)).toEqual({
    title: 'Checkout fails',
    description: 'It breaks.',
    category: 'Logic',
    severity: 'High',
    environmentId: null,
    stepsToReproduce: '',
    expectedBehavior: '',
    actualBehavior: 'Nothing happens',
    affectedUrl: '',
  });
});

test('the list keeps the event fields of an automatic incident, and the details add the latest event', async () => {
  const automatic: Incident = {
    ...seedIncidents()[0],
    source: 'automatic',
    fingerprint: 'abc',
    occurrenceCount: 48,
    firstSeenAt: '2026-12-26T10:00:00.000Z',
    lastSeenAt: '2026-12-26T11:34:00.000Z',
    latestEventId: 'event-1',
  };
  const latestEvent = {
    id: 'event-1', incidentId: automatic.id, projectId: automatic.projectId, type: 'error', message: 'Boom', stackTrace: 'Error: Boom', statusCode: 500,
    timestamp: '2026-12-26T11:34:00.000Z', receivedAt: '2026-12-26T11:34:00.000Z',
  };
  installFakeApi({ incidents: [{ ...automatic, latestEvent }] });

  expect(await listIncidents(automatic.projectId)).toEqual([automatic]);
  expect(await getIncident(automatic.id)).toEqual({ ...automatic, latestEvent });
});

test('a status change sends a trimmed note only for resolved, and none when it is blank', async () => {
  const api = installFakeApi();

  await changeIncidentStatus('incident-001', 'investigating', 'ignored');
  await changeIncidentStatus('incident-001', 'resolved', '   ');

  expect(api.requests.map((request) => request.body)).toEqual([{ status: 'investigating' }, { status: 'resolved' }]);
});

const events = [1, 2, 3].map((minute) => ({
  id: `event-${minute}`, incidentId: 'incident-001', projectId: 'project-001', type: 'error', message: `Boom ${minute}`,
  stackTrace: 'Error: Boom', timestamp: `2026-12-26T10:0${minute}:00.000Z`, receivedAt: `2026-12-26T10:0${minute}:00.000Z`,
}));

test('loads one page of the events of an incident, with the page, limit and sort that were asked', async () => {
  const api = installFakeApi({ incidentEvents: events });

  const answer = await listIncidentEvents('incident-001', { page: 2, limit: 2, sort: 'oldest' });

  expect(answer).toEqual({ data: [events[2]], pagination: { page: 2, limit: 2, total: 3, totalPages: 2, hasNextPage: false } });
  expect(api.requests[0]?.path).toBe('/api/incidents/incident-001/events?page=2&limit=2&sort=oldest');
});

test('without options sends no query and gets the newest events first', async () => {
  const api = installFakeApi({ incidentEvents: events });

  const { data } = await listIncidentEvents('incident-001');

  expect(data.map((event) => event.id)).toEqual(['event-3', 'event-2', 'event-1']);
  expect(api.requests[0]?.path).toBe('/api/incidents/incident-001/events');
});

test('rejects an unknown incident and an answer it cannot read', async () => {
  installFakeApi({ incidentEvents: [{ ...events[0], message: 1 } as never] });

  await expect(listIncidentEvents('missing')).rejects.toMatchObject({ status: 404 });
  await expect(listIncidentEvents('incident-001')).rejects.toMatchObject({ status: 502 });
});
