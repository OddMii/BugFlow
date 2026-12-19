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
