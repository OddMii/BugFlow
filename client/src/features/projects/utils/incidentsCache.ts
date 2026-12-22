import type { QueryClient } from '@tanstack/react-query';
import { INCIDENTS_KEY } from '../../../api/incidentQueryKeys';
import type { Project } from '../../../pages/types/project.types';

// Removed environments become "unknown" in the incidents on the server, so every cached incident may be old now.
export const invalidateIncidents = (queryClient: QueryClient) => queryClient.invalidateQueries({ queryKey: INCIDENTS_KEY });

const belongsToProject = (data: unknown, projectId: Project['id']) =>
  typeof data === 'object' && data !== null && 'projectId' in data && data.projectId === projectId;

// The server deletes a project's incidents with it; drop its list and the single incidents that were opened.
export const removeProjectIncidents = (queryClient: QueryClient, projectId: Project['id']) =>
  queryClient.removeQueries({
    queryKey: INCIDENTS_KEY,
    predicate: (query) => query.queryKey[1] === projectId || belongsToProject(query.state.data, projectId),
  });
