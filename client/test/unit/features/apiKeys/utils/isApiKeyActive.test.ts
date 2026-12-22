import { describe, expect, test } from 'vitest';
import isApiKeyActive from '../../../../../src/features/apiKeys/utils/isApiKeyActive';

describe('isApiKeyActive', () => {
  test('a key with no revokedAt is active', () => {
    expect(isApiKeyActive({})).toBe(true);
  });

  test('a revoked key is not active', () => {
    expect(isApiKeyActive({ revokedAt: '2026-12-22T10:00:00.000Z' })).toBe(false);
  });
});
