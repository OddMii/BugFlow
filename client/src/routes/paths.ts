export const PATHS = {
  projects: '/',
  projectDetails: '/:projectId',
  projectIncidents: '/:projectId/incidents',
  projectSettings: '/:projectId/settings',
} as const;

export const getProjectDetailsPath = (projectId: string) => `/${encodeURIComponent(projectId)}`;

export const getProjectIncidentsPath = (projectId: string) => `${getProjectDetailsPath(projectId)}/incidents`;

export const getProjectSettingsPath = (projectId: string) => `${getProjectDetailsPath(projectId)}/settings`;
