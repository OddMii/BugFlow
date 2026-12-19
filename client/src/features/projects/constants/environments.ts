import type { Environment } from '../../../types/environment.types';

export const MAX_ENVIRONMENTS = 5;
export const ENVIRONMENT_NAME_MAX_LENGTH = 50;

export const DEFAULT_ENVIRONMENTS: Environment[] = [
  { id: 'env-development', name: 'Development' },
  { id: 'env-staging', name: 'Staging' },
  { id: 'env-production', name: 'Production' },
];
