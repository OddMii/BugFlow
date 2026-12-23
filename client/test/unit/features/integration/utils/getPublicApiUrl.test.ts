import { expect, test } from 'vitest';
import getPublicApiUrl from '../../../../../src/features/integration/utils/getPublicApiUrl';

test('uses the configured address without a trailing slash', () => {
  expect(getPublicApiUrl('https://bugflow.example.com/', 'http://page')).toBe('https://bugflow.example.com');
});

test('falls back to the page address when nothing is configured', () => {
  expect(getPublicApiUrl(undefined, 'http://page')).toBe('http://page');
  expect(getPublicApiUrl('  ', 'http://page')).toBe('http://page');
});
