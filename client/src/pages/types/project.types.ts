import type { Environment } from '../../types/environment.types';

export type ProjectIconName =
  | 'cart'
  | 'cloud'
  | 'cpu'
  | 'database'
  | 'dollar'
  | 'folder'
  | 'globe'
  | 'graph'
  | 'mobile'
  | 'server'
  | 'shield';

export interface Project {
  id: string;
  name: string;
  icon?: ProjectIconName;
  description: string;
  technologies: string[];
  websiteUrl?: string;
  environments: Environment[];
  createdAt: string;
  updatedAt: string;
}

// What the user fills in; the server adds the id, the dates and the environments of a new project.
export type ProjectDraft = Pick<Project, 'name' | 'icon' | 'description' | 'technologies' | 'websiteUrl'>;
