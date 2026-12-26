import { expect, test } from 'vitest';
import { formatStatusCode, getStatusCodeKind } from '../../../../../src/features/incidents/utils/formatStatusCode';

test('adds the name of a known status code', () => {
  expect(formatStatusCode(500)).toBe('500 \u2014 Internal Server Error');
});

test('shows only the number of an unknown status code', () => {
  expect(formatStatusCode(599)).toBe('599');
});

test.each([
  [101, undefined],
  [200, 'success'],
  [302, 'redirect'],
  [404, 'clientError'],
  [500, 'serverError'],
])('the colour group of %s is %s', (code, kind) => {
  expect(getStatusCodeKind(code)).toBe(kind);
});
