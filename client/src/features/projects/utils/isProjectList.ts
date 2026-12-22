import type { Project } from '../../../pages/types/project.types';

export type StoredProject = Omit<Project, 'environments'> & Partial<Pick<Project, 'environments'>>;

const isEnvironment = (value: unknown) => {
  if (typeof value !== 'object' || value === null) return false;
  const environment = value as Record<string, unknown>;
  return typeof environment.id === 'string' && typeof environment.name === 'string';
};

export const isProject = (value: unknown): value is StoredProject => {
  if (typeof value !== 'object' || value === null) return false;
  const project = value as Record<string, unknown>;
  return (
    ['id', 'name', 'description', 'createdAt', 'updatedAt'].every((key) => typeof project[key] === 'string') &&
    Array.isArray(project.technologies) &&
    project.technologies.every((technology) => typeof technology === 'string') &&
    (project.environments === undefined ||
      (Array.isArray(project.environments) && project.environments.every(isEnvironment)))
  );
};

export const isProjectList = (value: unknown): value is StoredProject[] => Array.isArray(value) && value.every(isProject);
