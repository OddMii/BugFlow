import { renderHook } from '@testing-library/react';
import { expect, test } from 'vitest';
import useProjectIncidentCount from '../../../../../src/features/incidents/hooks/useProjectIncidentCount';
import { installFakeApi } from '../../../../fakeApi';

test('counts the incidents of one project on the server', async () => {
  const api = installFakeApi();
  const { result } = renderHook(() => useProjectIncidentCount());

  expect(await result.current.countProjectIncidents('project-001')).toBe(
    api.state.incidents.filter((incident) => incident.projectId === 'project-001').length,
  );
  expect(await result.current.countProjectIncidents('project-without-incidents')).toBe(0);
});
