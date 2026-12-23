import { expect, test } from 'vitest';
import { getIncidentDetailsPath, getProjectDetailsPath, getProjectIntegrationPath, getProjectSettingsPath } from '../../../src/routes/paths';

test('the details path is only the project id', () => {
  expect(getProjectDetailsPath('project-001')).toBe('/project-001');
});

test('special characters in the id are encoded', () => {
  expect(getProjectDetailsPath('a/b c')).toBe('/a%2Fb%20c');
});

test('the settings path is the details path plus /settings', () => {
  expect(getProjectSettingsPath('project-001')).toBe('/project-001/settings');
});

test('an incident path is under the project incidents, with the id encoded', () => {
  expect(getIncidentDetailsPath('project-001', 'a/b')).toBe('/project-001/incidents/a%2Fb');
});

test('the integration path is the details path plus /integration', () => {
  expect(getProjectIntegrationPath('project-001')).toBe('/project-001/integration');
});
