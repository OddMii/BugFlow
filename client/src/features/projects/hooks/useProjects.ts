import useLocalStorage from '../../../hooks/useLocalStorage';
import { isProjectList, type StoredProject } from '../utils/isProjectList';
import { DEFAULT_ENVIRONMENTS } from '../constants/environments';
import type { Project } from '../../../pages/types/project.types';

export const PROJECTS_STORAGE_KEY = 'bugflow.projects';

const useProjects = (initialProjects: Project[]) => {
  const [storedProjects, setProjects] = useLocalStorage<StoredProject[]>(
    PROJECTS_STORAGE_KEY,
    initialProjects,
    isProjectList,
  );
  const projects: Project[] = storedProjects.map((project) => ({
    ...project,
    environments: project.environments ?? DEFAULT_ENVIRONMENTS,
  }));

  const addProject = (project: Project) => setProjects((current) => [project, ...current]);
  const updateProject = (project: Project) =>
    setProjects((current) => current.map((item) => (item.id === project.id ? project : item)));
  const deleteProject = (id: Project['id']) => setProjects((current) => current.filter((item) => item.id !== id));

  return { projects, addProject, updateProject, deleteProject };
};

export default useProjects;
