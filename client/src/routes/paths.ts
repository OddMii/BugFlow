export const PATHS = {
  projects: '/',
  projectDetails: '/:projectId',
  projectIncidents: '/:projectId/incidents',
  incidentDetails: '/:projectId/incidents/:incidentId',
  projectSettings: '/:projectId/settings',
} as const;

export const getProjectDetailsPath = (projectId: string) => `/${encodeURIComponent(projectId)}`;

export const getProjectIncidentsPath = (projectId: string) => `${getProjectDetailsPath(projectId)}/incidents`;

export const getIncidentDetailsPath = (projectId: string, incidentId: string) =>
  `${getProjectIncidentsPath(projectId)}/${encodeURIComponent(incidentId)}`;

export const getProjectSettingsPath = (projectId: string) => `${getProjectDetailsPath(projectId)}/settings`;
