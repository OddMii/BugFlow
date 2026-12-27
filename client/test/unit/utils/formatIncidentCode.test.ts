import { expect, test } from 'vitest';
import { formatIncidentCode } from '../../../src/utils/formatIncidentCode';

test('pads the number to three digits and keeps longer numbers', () => {
  expect(formatIncidentCode(1)).toBe('BUG-001');
  expect(formatIncidentCode(1234)).toBe('BUG-1234');
});
