import { expect, test } from 'vitest';
import { getEnvironmentNameError } from '../../../../../src/features/projects/utils/getEnvironmentNameError';

test('accepts a new name', () => {
  expect(getEnvironmentNameError('Staging', ['Production'])).toBeUndefined();
});

test('rejects an empty or blank name', () => {
  expect(getEnvironmentNameError('', [])).toBe('Enter an environment name.');
  expect(getEnvironmentNameError('   ', [])).toBe('Enter an environment name.');
});

test.each(['unknown', ' Not Specified ', 'Unknown / Not specified'])('rejects the reserved name "%s"', (name) => {
  expect(getEnvironmentNameError(name, [])).toBe('This name is reserved for an unknown environment.');
});

test('rejects a duplicate, ignoring case and spaces', () => {
  expect(getEnvironmentNameError(' production ', ['Production'])).toBe('This environment already exists.');
});
