import type { Project } from '../../../pages/types/project.types';

const isProject = (value: unknown): value is Project => {
  if (typeof value !== 'object' || value === null) return false;
  const project = value as Record<string, unknown>;
  return (
    ['id', 'name', 'description', 'createdAt', 'updatedAt'].every((key) => typeof project[key] === 'string') &&
    Array.isArray(project.technologies) &&
    project.technologies.every((technology) => typeof technology === 'string')
  );
};

export const isProjectList = (value: unknown): value is Project[] => Array.isArray(value) && value.every(isProject);
