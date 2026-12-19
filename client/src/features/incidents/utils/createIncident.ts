import type { Incident } from '../types/incident.types';

export type IncidentDraft = Pick<
  Incident,
  | 'title'
  | 'description'
  | 'category'
  | 'severity'
  | 'environmentId'
  | 'stepsToReproduce'
  | 'expectedBehavior'
  | 'actualBehavior'
  | 'affectedUrl'
>;

const optional = (value: string | undefined) => value?.trim() || undefined;

export const createIncident = (draft: IncidentDraft, projectId: string, now = new Date()): Incident => ({
  ...draft,
  id: `incident-${now.getTime()}`,
  projectId,
  title: draft.title.trim(),
  description: draft.description.trim(),
  stepsToReproduce: optional(draft.stepsToReproduce),
  expectedBehavior: optional(draft.expectedBehavior),
  actualBehavior: optional(draft.actualBehavior),
  affectedUrl: optional(draft.affectedUrl),
  status: 'open',
  source: 'manual',
  createdAt: now.toISOString(),
  updatedAt: now.toISOString(),
});
