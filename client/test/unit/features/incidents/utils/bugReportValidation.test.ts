import { expect, test } from 'vitest';
import { isDescriptionValid, isTitleValid } from '../../../../../src/features/incidents/utils/bugReportValidation';

test('a title must be 2-120 characters', () => {
  expect(isTitleValid('a')).toBe(false);
  expect(isTitleValid('ab')).toBe(true);
  expect(isTitleValid('a'.repeat(120))).toBe(true);
  expect(isTitleValid('a'.repeat(121))).toBe(false);
});

test('a description must be 10-2000 characters', () => {
  expect(isDescriptionValid('a'.repeat(9))).toBe(false);
  expect(isDescriptionValid('a'.repeat(10))).toBe(true);
  expect(isDescriptionValid('a'.repeat(2000))).toBe(true);
  expect(isDescriptionValid('a'.repeat(2001))).toBe(false);
});

test('surrounding spaces do not count', () => {
  expect(isTitleValid('   ')).toBe(false);
  expect(isTitleValid('  a  ')).toBe(false);
  expect(isDescriptionValid('   short   ')).toBe(false);
});
