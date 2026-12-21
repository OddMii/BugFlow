import { useCallback } from 'react';
import { listIncidents } from '../api/incidentsApi';

// The delete dialog says how many incidents go with the project. The server deletes them together with the project.
const useProjectIncidentCount = () => {
  const countProjectIncidents = useCallback(async (projectId: string) => (await listIncidents(projectId)).length, []);
  return { countProjectIncidents };
};

export default useProjectIncidentCount;
