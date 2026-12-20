import { expect, test } from 'vitest';
import { STATUS_OPTIONS } from '../../../../../src/features/incidents/constants/bugReportOptions';
import {
  canChangeStatus,
  getAllowedStatuses,
} from '../../../../../src/features/incidents/utils/statusTransitions';

test.each([
  ['open', 'investigating'],
  ['open', 'resolved'],
  ['investigating', 'open'],
  ['investigating', 'resolved'],
  ['resolved', 'open'],
] as const)('allows %s -> %s', (from, to) => {
  expect(canChangeStatus(from, to)).toBe(true);
});

test('does not allow a resolved bug to go straight back to investigating', () => {
  expect(canChangeStatus('resolved', 'investigating')).toBe(false);
});

test.each(STATUS_OPTIONS)('does not allow changing %s to itself', (status) => {
  expect(canChangeStatus(status, status)).toBe(false);
});

test('lists the statuses that can follow each status', () => {
  expect(getAllowedStatuses('open')).toEqual(['investigating', 'resolved']);
  expect(getAllowedStatuses('investigating')).toEqual(['open', 'resolved']);
  expect(getAllowedStatuses('resolved')).toEqual(['open']);
});
