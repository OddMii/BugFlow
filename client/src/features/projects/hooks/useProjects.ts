import useLocalStorage from './useLocalStorage';
import { isProjectList } from '../utils/isProjectList';
import type { Project } from '../../../pages/types/project.types';

export const PROJECTS_STORAGE_KEY = 'bugflow.projects';

const useProjects = (initialProjects: Project[]) => {
  const [projects, setProjects] = useLocalStorage(PROJECTS_STORAGE_KEY, initialProjects, isProjectList);

  const addProject = (project: Project) => setProjects((current) => [project, ...current]);
  const updateProject = (project: Project) =>
    setProjects((current) => current.map((item) => (item.id === project.id ? project : item)));
  const deleteProject = (id: Project['id']) => setProjects((current) => current.filter((item) => item.id !== id));

  return { projects, addProject, updateProject, deleteProject };
};

export default useProjects;
