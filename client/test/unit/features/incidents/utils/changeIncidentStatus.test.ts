import { expect, test } from 'vitest';
import { changeIncidentStatus } from '../../../../../src/features/incidents/utils/changeIncidentStatus';
import { createIncident } from '../../../../../src/features/incidents/utils/createIncident';
import { isIncidentList } from '../../../../../src/features/incidents/utils/isIncidentList';
import { updateIncident } from '../../../../../src/features/incidents/utils/updateIncident';

const draft = {
  title: 'Title',
  description: 'Description',
  category: 'Logic',
  severity: 'Low',
  environmentId: null,
} as const;

const created = createIncident(draft, 'project-001', 1, new Date('2026-12-01T00:00:00Z'));
const at = (day: number) => new Date(`2026-12-0${day}T00:00:00Z`);

test('creating an incident is not a status change', () => {
  expect(created.statusHistory).toBeUndefined();
});

test('adds a record with the previous status, new status and time, without changing the original', () => {
  const changed = changeIncidentStatus(created, 'investigating', at(2));

  expect(changed).toMatchObject({ status: 'investigating', updatedAt: '2026-12-02T00:00:00.000Z' });
  expect(changed.statusHistory).toEqual([
    {
      id: 'history-001',
      previousStatus: 'open',
      newStatus: 'investigating',
      changedAt: '2026-12-02T00:00:00.000Z',
      triggeredBy: 'user',
    },
  ]);
  expect(created.status).toBe('open');
  expect(created.statusHistory).toBeUndefined();
});

test('keeps every transition when an incident is resolved and reopened', () => {
  const investigating = changeIncidentStatus(created, 'investigating', at(2));
  const resolved = changeIncidentStatus(investigating, 'resolved', at(3));
  const reopened = changeIncidentStatus(resolved, 'open', at(4));
  const resolvedAgain = changeIncidentStatus(reopened, 'resolved', at(5));

  expect(resolvedAgain.statusHistory?.map((item) => [item.id, item.previousStatus, item.newStatus])).toEqual([
    ['history-001', 'open', 'investigating'],
    ['history-002', 'investigating', 'resolved'],
    ['history-003', 'resolved', 'open'],
    ['history-004', 'open', 'resolved'],
  ]);
  expect(resolvedAgain.statusHistory?.slice(0, 2)).toEqual(resolved.statusHistory);
  expect(resolved.resolvedAt).toBe('2026-12-03T00:00:00.000Z');
  expect(reopened.resolvedAt).toBeUndefined();
  expect(resolvedAgain.resolvedAt).toBe('2026-12-05T00:00:00.000Z');
  expect(isIncidentList(JSON.parse(JSON.stringify([resolvedAgain, reopened])))).toBe(true);
});

test('ignores the current status and transitions that are not allowed', () => {
  expect(changeIncidentStatus(created, 'open', at(2))).toBe(created);

  const resolved = changeIncidentStatus(created, 'resolved', at(2));
  expect(changeIncidentStatus(resolved, 'investigating', at(3))).toBe(resolved);
});

test('editing the report keeps the status history', () => {
  const investigating = changeIncidentStatus(created, 'investigating', at(2));

  expect(updateIncident(investigating, draft, at(3)).statusHistory).toEqual(investigating.statusHistory);
});
