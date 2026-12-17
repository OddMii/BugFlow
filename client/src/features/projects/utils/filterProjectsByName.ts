import type { Project } from '../../../pages/types/project.types';

const filterProjectsByName = (projects: Project[], search: string): Project[] => {
  const query = search.trim().toLowerCase();
  if (!query) return projects;
  return projects.filter((project) => project.name.toLowerCase().includes(query));
};

export default filterProjectsByName;
