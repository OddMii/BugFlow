export const PATHS = {
  projects: '/',
  projectDetails: '/:projectId',
  projectSettings: '/:projectId/settings',
} as const;

export const getProjectDetailsPath = (projectId: string) => `/${encodeURIComponent(projectId)}`;

export const getProjectSettingsPath = (projectId: string) => `${getProjectDetailsPath(projectId)}/settings`;
