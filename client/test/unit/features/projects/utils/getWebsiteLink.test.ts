import { expect, test } from 'vitest';
import getWebsiteLink from '../../../../../src/features/projects/utils/getWebsiteLink';

test('shows the host without the protocol', () => {
  expect(getWebsiteLink('https://shopsphere.example.com')).toEqual({
    href: 'https://shopsphere.example.com/',
    label: 'shopsphere.example.com',
  });
});

test('keeps a path and query in the label', () => {
  expect(getWebsiteLink('http://example.com/app?x=1')?.label).toBe('example.com/app?x=1');
});

test('returns nothing for a missing or empty url', () => {
  expect(getWebsiteLink(undefined)).toBeUndefined();
  expect(getWebsiteLink('')).toBeUndefined();
});

test('refuses non-http protocols and invalid urls', () => {
  expect(getWebsiteLink('javascript:alert(1)')).toBeUndefined();
  expect(getWebsiteLink('not a url')).toBeUndefined();
});
