import { expect, test } from 'vitest';
import formatAppVersion from '../../../src/utils/formatAppVersion';

test('prefixes the version with "v"', () => {
  expect(formatAppVersion('1.2.3')).toBe('v1.2.3');
});

test('returns an empty string when the version is unknown', () => {
  expect(formatAppVersion(undefined)).toBe('');
  expect(formatAppVersion('')).toBe('');
});
