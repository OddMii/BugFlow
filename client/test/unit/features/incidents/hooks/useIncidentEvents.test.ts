import { renderHook, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import useIncidentEvents from '../../../../../src/features/incidents/hooks/useIncidentEvents';
import type { IncidentEvent } from '../../../../../src/features/incidents/types/incident.types';
import { installFakeApi } from '../../../../fakeApi';
import { createQueryWrapper } from '../../../../queryWrapper';

const events: IncidentEvent[] = [1, 2, 3].map((minute) => ({
  id: `event-${minute}`, incidentId: 'incident-001', projectId: 'project-001', type: 'error', message: 'Boom',
  timestamp: `2026-12-26T10:0${minute}:00.000Z`, receivedAt: `2026-12-26T10:0${minute}:00.000Z`,
}));

test('keeps the page on screen while the next one loads', async () => {
  installFakeApi({ incidentEvents: events });
  const { result, rerender } = renderHook(({ page }) => useIncidentEvents('incident-001', { page, limit: 2, sort: 'newest' }), {
    wrapper: createQueryWrapper(),
    initialProps: { page: 1 },
  });
  await waitFor(() => expect(result.current.data?.data.map((event) => event.id)).toEqual(['event-3', 'event-2']));

  rerender({ page: 2 });
  expect(result.current.isPlaceholderData).toBe(true);
  expect(result.current.data?.pagination.page).toBe(1);

  await waitFor(() => expect(result.current.data?.data.map((event) => event.id)).toEqual(['event-1']));
  expect(result.current.isPlaceholderData).toBe(false);
});

test.each([
  ['', true],
  ['incident-001', false],
])('asks for nothing with the id %j and enabled %s', (id, enabled) => {
  const api = installFakeApi({ incidentEvents: events });
  const { result } = renderHook(() => useIncidentEvents(id, { page: 1, limit: 2, sort: 'newest' }, enabled), { wrapper: createQueryWrapper() });

  expect(result.current.fetchStatus).toBe('idle');
  expect(api.requests).toEqual([]);
});
