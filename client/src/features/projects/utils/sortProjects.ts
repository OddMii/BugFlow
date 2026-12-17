import type { Project } from '../../../pages/types/project.types';
import type { ProjectSortKey } from '../constants/projectSortOptions';

const byDate = (field: 'createdAt' | 'updatedAt') => (a: Project, b: Project) =>
  new Date(a[field]).getTime() - new Date(b[field]).getTime();

const byName = (a: Project, b: Project) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });

const sortProjects = (projects: Project[], sort: ProjectSortKey): Project[] => {
  const copy = [...projects];
  switch (sort) {
    case 'updated':
      return copy.sort((a, b) => byDate('updatedAt')(b, a));
    case 'newest':
      return copy.sort((a, b) => byDate('createdAt')(b, a));
    case 'oldest':
      return copy.sort(byDate('createdAt'));
    case 'name-asc':
      return copy.sort(byName);
    case 'name-desc':
      return copy.sort((a, b) => byName(b, a));
  }
};

export default sortProjects;
