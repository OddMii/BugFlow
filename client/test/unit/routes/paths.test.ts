import { expect, test } from 'vitest';
import { getProjectDetailsPath, getProjectSettingsPath } from '../../../src/routes/paths';

test('the details path is only the project id', () => {
  expect(getProjectDetailsPath('project-001')).toBe('/project-001');
});

test('special characters in the id are encoded', () => {
  expect(getProjectDetailsPath('a/b c')).toBe('/a%2Fb%20c');
});

test('the settings path is the details path plus /settings', () => {
  expect(getProjectSettingsPath('project-001')).toBe('/project-001/settings');
});
