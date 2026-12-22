import { expectShape, request } from '../../../api/apiClient';
import { DEFAULT_ENVIRONMENTS } from '../constants/environments';
import { isProject, isProjectList } from '../utils/isProjectList';
import type { Project, ProjectDraft } from '../../../pages/types/project.types';

const OBJECT_ID = /^[0-9a-f]{24}$/i;

// A new environment has a temporary id made in the browser. Only an id the server gave is sent back; without one, the server adds the environment.
export const toEnvironmentInput = (environments: Project['environments']) =>
  environments.map(({ id, name }) => (OBJECT_ID.test(id) ? { id, name } : { name }));

// An empty text tells the server to clear the field; a missing key would keep the old value.
const toFields = (draft: ProjectDraft) => ({
  name: draft.name,
  icon: draft.icon,
  description: draft.description,
  technologies: draft.technologies,
  websiteUrl: draft.websiteUrl ?? '',
});

const readProject = (data: unknown): Project => {
  const project = expectShape(data, isProject);
  return { ...project, environments: project.environments ?? [] };
};

export const listProjects = async (): Promise<Project[]> => {
  const projects = expectShape(await request('/projects'), isProjectList);
  return projects.map((project) => ({ ...project, environments: project.environments ?? [] }));
};

export const getProject = async (id: Project['id']): Promise<Project> => readProject(await request(`/projects/${id}`));

export const createProject =async (draft: ProjectDraft): Promise<Project> =>
  readProject(
    await request('/projects', {
      method: 'POST',
      body: { ...toFields(draft), environments: toEnvironmentInput(DEFAULT_ENVIRONMENTS) },
    }),
  );

export const updateProject = async (project: Project): Promise<Project> =>
  readProject(
    await request(`/projects/${project.id}`, {
      method: 'PATCH',
      body: { ...toFields(project), environments: toEnvironmentInput(project.environments) },
    }),
  );

export const deleteProject = async (id: Project['id']): Promise<void> => {
  await request(`/projects/${id}`, { method: 'DELETE' });
};
