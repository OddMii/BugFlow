import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import useRemoteData from '../../../hooks/useRemoteData';
import * as projectsApi from '../api/projectsApi';
import { getProjectKey } from '../utils/projectQueryKey';
import { invalidateIncidents, removeProjectIncidents } from '../utils/incidentsCache';
import type { Project, ProjectDraft } from '../../../pages/types/project.types';

// The server is the source of truth. The mutations resolve when the server accepted the change and reject with an ApiError otherwise.
const useProjects = () => {
  const queryClient = useQueryClient();
  const { data, status, error, setData, reload } = useRemoteData(['projects'], projectsApi.listProjects);
  const projects: Project[] = data ?? [];

  const addProject = useCallback(
    async (draft: ProjectDraft) => {
      const created = await projectsApi.createProject(draft);
      setData((current) => [created, ...current]);
      return created;
    },
    [setData],
  );

  // useProject keeps its own copy of one project; it must follow the list or a page would show old data.
  const updateProject = useCallback(
    async (project: Project) => {
      const updated = await projectsApi.updateProject(project);
      setData((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      queryClient.setQueryData(getProjectKey(updated.id), updated);
      invalidateIncidents(queryClient);
      return updated;
    },
    [setData, queryClient],
  );

  const deleteProject = useCallback(
    async (id: Project['id']) => {
      await projectsApi.deleteProject(id);
      setData((current) => current.filter((item) => item.id !== id));
      queryClient.removeQueries({ queryKey: getProjectKey(id) });
      removeProjectIncidents(queryClient, id);
    },
    [setData, queryClient],
  );

  return { projects, status, error, reload, addProject, updateProject, deleteProject };
};

export default useProjects;
