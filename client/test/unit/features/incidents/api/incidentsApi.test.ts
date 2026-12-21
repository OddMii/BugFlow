import { expect, test } from 'vitest';
import { changeIncidentStatus, toIncidentFields } from '../../../../../src/features/incidents/api/incidentsApi';
import { installFakeApi } from '../../../../fakeApi';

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

test('a status change sends a trimmed note only for resolved, and none when it is blank', async () => {
  const api = installFakeApi();

  await changeIncidentStatus('incident-001', 'investigating', 'ignored');
  await changeIncidentStatus('incident-001', 'resolved', '   ');

  expect(api.requests.map((request) => request.body)).toEqual([{ status: 'investigating' }, { status: 'resolved' }]);
});
