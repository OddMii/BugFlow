import useRemoteData from '../../../hooks/useRemoteData';
import * as projectsApi from '../api/projectsApi';
import { getProjectKey } from '../utils/projectQueryKey';
import type { Project } from '../../../pages/types/project.types';

// Loads one project from the server. An unknown id ends as an error; isNotFound tells it apart from a failed load.
const useProject = (id: Project['id']) => {
  const { data, status, error, isNotFound, reload } = useRemoteData(getProjectKey(id), () => projectsApi.getProject(id));
  return { project: data, status, error, isNotFound, reload };
};

export default useProject;
