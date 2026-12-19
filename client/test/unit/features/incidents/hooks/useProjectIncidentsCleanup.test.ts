import { act, renderHook } from '@testing-library/react';
import { expect, test } from 'vitest';
import useProjectIncidentsCleanup from '../../../../../src/features/incidents/hooks/useProjectIncidentsCleanup';
import {
  INCIDENTS_STORAGE_KEY,
  INCIDENT_COUNTERS_STORAGE_KEY,
} from '../../../../../src/features/incidents/hooks/useStoredIncidents';
import incidents from '../../../../../src/features/incidents/data/incidents.json';

const countOf = (projectId: string) => incidents.filter((incident) => incident.projectId === projectId).length;
const stored = (key: string): unknown => JSON.parse(window.localStorage.getItem(key) ?? 'null');

test('counts only the incidents of the given project', () => {
  const { result } = renderHook(() => useProjectIncidentsCleanup());

  expect(result.current.countProjectIncidents('project-001')).toBe(countOf('project-001'));
  expect(result.current.countProjectIncidents('nope')).toBe(0);
});

test('deletes the project incidents and counter, and keeps the others', () => {
  window.localStorage.setItem(INCIDENT_COUNTERS_STORAGE_KEY, JSON.stringify({ 'project-001': 7, 'project-002': 4 }));
  const { result } = renderHook(() => useProjectIncidentsCleanup());

  act(() => result.current.deleteProjectIncidents('project-001'));

  expect(stored(INCIDENTS_STORAGE_KEY)).toEqual(incidents.filter((incident) => incident.projectId !== 'project-001'));
  expect(stored(INCIDENT_COUNTERS_STORAGE_KEY)).toEqual({ 'project-002': 4 });
  expect(result.current.countProjectIncidents('project-001')).toBe(0);
});

test('writes nothing for a project without incidents', () => {
  const { result } = renderHook(() => useProjectIncidentsCleanup());

  act(() => result.current.deleteProjectIncidents('nope'));

  expect(window.localStorage.getItem(INCIDENTS_STORAGE_KEY)).toBeNull();
  expect(window.localStorage.getItem(INCIDENT_COUNTERS_STORAGE_KEY)).toBeNull();
});
