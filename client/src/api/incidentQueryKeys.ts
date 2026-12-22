// Cache keys of the incidents. They live here, not in the incidents feature, because the projects feature must also reach them
export const INCIDENTS_KEY = ['incidents'] as const;
export const getProjectIncidentsKey = (projectId: string) => [...INCIDENTS_KEY, projectId] as const;
export const getIncidentDetailKey = (id: string) => [...INCIDENTS_KEY, 'detail', id] as const;
