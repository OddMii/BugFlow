import { expect, test } from 'vitest';
import incidents from '../../../../../src/features/incidents/data/incidents.json';
import projects from '../../../../../src/pages/data/projects.json';

test('every mock incident is open, manual and points to an existing project and environment', () => {
  for (const incident of incidents) {
    const project = projects.find((item) => item.id === incident.projectId);
    expect(project).toBeDefined();
    expect(incident.status).toBe('open');
    expect(incident.source).toBe('manual');
    if (incident.environmentId !== null) {
      expect(project?.environments.map((environment) => environment.id)).toContain(incident.environmentId);
    }
  }
});
