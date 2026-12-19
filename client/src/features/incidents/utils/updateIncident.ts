import { normalizeDraft, type IncidentDraft } from './createIncident';
import type { Incident } from '../types/incident.types';

export const updateIncident = (incident: Incident, draft: IncidentDraft, now = new Date()): Incident => ({
  ...incident,
  ...normalizeDraft(draft),
  updatedAt: now.toISOString(),
});
