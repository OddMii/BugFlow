import { act, renderHook } from '@testing-library/react';
import { beforeEach, expect, test } from 'vitest';
import useIncidents from '../../../../../src/features/incidents/hooks/useIncidents';
import { INCIDENTS_STORAGE_KEY } from '../../../../../src/features/incidents/store/incidentAtoms';

beforeEach(() => localStorage.clear());

test('a status change is stored with its history and survives a reload', () => {
  const first = renderHook(() => useIncidents('project-001'));
  act(() => first.result.current.updateIncidentStatus('incident-001', 'investigating'));
  act(() => first.result.current.updateIncidentStatus('incident-001', 'resolved'));
  first.unmount();

  const { result } = renderHook(() => useIncidents('project-001'));
  const changed = result.current.incidents.find((item) => item.id === 'incident-001');
  const other = result.current.incidents.find((item) => item.id === 'incident-002');

  expect(changed?.status).toBe('resolved');
  expect(changed?.statusHistory?.map((item) => item.newStatus)).toEqual(['investigating', 'resolved']);
  expect(other?.statusHistory).toBeUndefined();
  expect(localStorage.getItem(INCIDENTS_STORAGE_KEY)).toContain('history-002');
});
