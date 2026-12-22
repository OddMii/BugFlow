import { expect, test } from 'vitest';
import { isValidUrl } from '../../../src/utils/isValidUrl';

test.each(['http://example.com', 'https://example.com/path?x=1', 'http://localhost:3000'])('accepts %s', (url) => {
  expect(isValidUrl(url)).toBe(true);
});

test.each(['', 'example.com', 'ftp://example.com', 'javascript:alert(1)', 'http://intranet', 'not a url'])('rejects "%s"', (url) => {
  expect(isValidUrl(url)).toBe(false);
});
