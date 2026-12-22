import { useCallback } from 'react';
import useRemoteData from '../../../hooks/useRemoteData';
import * as projectsApi from '../api/projectsApi';
import type { Project, ProjectDraft } from '../../../pages/types/project.types';

// The server is the source of truth. The mutations resolve when the server accepted the change and reject with an ApiError otherwise.
const useProjects = () => {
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

  const updateProject = useCallback(
    async (project: Project) => {
      const updated = await projectsApi.updateProject(project);
      setData((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      return updated;
    },
    [setData],
  );

  const deleteProject = useCallback(
    async (id: Project['id']) => {
      await projectsApi.deleteProject(id);
      setData((current) => current.filter((item) => item.id !== id));
    },
    [setData],
  );

  return { projects, status, error, reload, addProject, updateProject, deleteProject };
};

export default useProjects;
