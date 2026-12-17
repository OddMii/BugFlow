import { expect, test } from 'vitest';
import {
  isValidUrl, isNameTooShort, isNameTaken, isDescriptionValid, isWebsiteUrlValid,
} from '../../../../../src/features/projects/utils/projectValidation';

test('a name needs at least two characters after trimming', () => {
  expect(isNameTooShort(' a ')).toBe(true);
  expect(isNameTooShort('ab')).toBe(false);
});

test('names are compared ignoring case and surrounding spaces', () => {
  expect(isNameTaken(' shopsphere ', ['ShopSphere'])).toBe(true);
  expect(isNameTaken('Orbit', ['ShopSphere'])).toBe(false);
});

test('a description needs at least two characters after trimming', () => {
  expect(isDescriptionValid(' x ')).toBe(false);
  expect(isDescriptionValid('ok')).toBe(true);
});

test('urls must be http(s) with a dotted host or localhost', () => {
  expect(isValidUrl('https://example.com')).toBe(true);
  expect(isValidUrl('http://localhost:3000')).toBe(true);
  expect(isValidUrl('ftp://example.com')).toBe(false);
  expect(isValidUrl('https://nodot')).toBe(false);
  expect(isValidUrl('example.com')).toBe(false);
});

test('an empty website is valid because it is optional', () => {
  expect(isWebsiteUrlValid('  ')).toBe(true);
  expect(isWebsiteUrlValid('nope')).toBe(false);
});
