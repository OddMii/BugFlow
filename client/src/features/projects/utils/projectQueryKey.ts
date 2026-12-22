import type { Project } from '../../../pages/types/project.types';

// Cache key of one project. useProject reads it and useProjects keeps it in step with the list.
export const getProjectKey = (id: Project['id']) => ['projects', 'detail', id] as const;
