import { expect, test } from 'vitest';
import { createApiKeySchema } from '../../../../../src/features/apiKeys/utils/apiKeyValidation';

const check = (name: string) => createApiKeySchema.safeParse({ name });

test('accepts a name of 2 to 50 characters, after trimming', () => {
  expect(check('CI').success).toBe(true);
  expect(check('a'.repeat(50)).success).toBe(true);
  expect(createApiKeySchema.parse({ name: '  CI  ' })).toEqual({ name: 'CI' });
});

test('refuses a name that is too short or too long', () => {
  expect(check('').error?.issues[0]?.message).toMatch(/at least 2/);
  expect(check(' a ').error?.issues[0]?.message).toMatch(/at least 2/);
  expect(check('a'.repeat(51)).error?.issues[0]?.message).toMatch(/at most 50/);
});
