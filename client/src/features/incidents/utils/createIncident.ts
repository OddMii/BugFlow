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

export const normalizeDraft = (draft: IncidentDraft): IncidentDraft => ({
  ...draft,
  title: draft.title.trim(),
  description: draft.description.trim(),
  stepsToReproduce: optional(draft.stepsToReproduce),
  expectedBehavior: optional(draft.expectedBehavior),
  actualBehavior: optional(draft.actualBehavior),
  affectedUrl: optional(draft.affectedUrl),
});

export const createIncident = (draft: IncidentDraft, projectId: string, number: number, now = new Date()): Incident => ({
  ...normalizeDraft(draft),
  id: `incident-${now.getTime()}`,
  projectId,
  number,
  status: 'open',
  source: 'manual',
  createdAt: now.toISOString(),
  updatedAt: now.toISOString(),
});
