import { expect, test } from 'vitest';
import { getApiKeyNameError } from '../../../../../src/features/apiKeys/utils/apiKeyValidation';

test('accepts a name of 2 to 50 characters, after trimming', () => {
  expect(getApiKeyNameError('CI')).toBeUndefined();
  expect(getApiKeyNameError('  CI  ')).toBeUndefined();
  expect(getApiKeyNameError('a'.repeat(50))).toBeUndefined();
});

test('refuses a name that is too short or too long', () => {
  expect(getApiKeyNameError('')).toMatch(/at least 2/);
  expect(getApiKeyNameError(' a ')).toMatch(/at least 2/);
  expect(getApiKeyNameError('a'.repeat(51))).toMatch(/at most 50/);
});
