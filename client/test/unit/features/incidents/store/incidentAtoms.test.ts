import { createStore } from 'jotai';
import { expect, test } from 'vitest';
import {
  INCIDENTS_STORAGE_KEY,
  incidentsAtom,
  updateIncidentStatusAtom,
} from '../../../../../src/features/incidents/store/incidentAtoms';

const find = (store: ReturnType<typeof createStore>, id: string) => store.get(incidentsAtom).find((item) => item.id === id);
const storedIncidents = () => window.localStorage.getItem(INCIDENTS_STORAGE_KEY);

test('finds the incident by ID, changes its status and saves it', () => {
  const store = createStore();
  const before = find(store, 'incident-002');

  expect(store.set(updateIncidentStatusAtom, 'incident-001', 'investigating')).toBe('updated');

  const changed = find(store, 'incident-001');
  expect(changed?.status).toBe('investigating');
  expect(changed?.updatedAt).not.toBe('2026-12-11T09:20:00Z');
  expect(changed?.statusHistory).toMatchObject([{ previousStatus: 'open', newStatus: 'investigating' }]);
  expect(find(store, 'incident-002')).toEqual(before);
  expect(JSON.parse(storedIncidents() ?? 'null')).toEqual(JSON.parse(JSON.stringify(store.get(incidentsAtom))));
});

test('saves the resolution details and clears them when the incident is reopened', () => {
  const store = createStore();

  store.set(updateIncidentStatusAtom, 'incident-001', 'resolved', '  Fixed the handler.  ');
  const resolved = find(store, 'incident-001');
  expect(resolved?.resolutionNote).toBe('Fixed the handler.');
  expect(resolved?.resolvedAt).toBe(resolved?.updatedAt);

  store.set(updateIncidentStatusAtom, 'incident-001', 'open', 'ignored');
  const reopened = find(store, 'incident-001');
  expect(reopened?.resolutionNote).toBeUndefined();
  expect(reopened?.resolvedAt).toBeUndefined();
  expect(reopened?.statusHistory).toHaveLength(2);
});

test.each([
  ['nope', 'resolved', 'not-found'],
  ['incident-001', 'open', 'unchanged'],
] as const)('changes and saves nothing for %s to %s', (id, status, result) => {
  const store = createStore();
  const before = store.get(incidentsAtom);

  expect(store.set(updateIncidentStatusAtom, id, status)).toBe(result);
  expect(store.get(incidentsAtom)).toBe(before);
  expect(storedIncidents()).toBeNull();
});

test('rejects a transition that is not allowed', () => {
  const store = createStore();
  store.set(updateIncidentStatusAtom, 'incident-001', 'resolved');
  const saved = storedIncidents();

  expect(store.set(updateIncidentStatusAtom, 'incident-001', 'investigating')).toBe('invalid-transition');
  expect(storedIncidents()).toBe(saved);
});
