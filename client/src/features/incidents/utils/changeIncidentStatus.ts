import { canChangeStatus } from './statusTransitions';
import type { Incident, IncidentStatus } from '../types/incident.types';

export const changeIncidentStatus = (
  incident: Incident,
  newStatus: IncidentStatus,
  now = new Date(),
  resolutionNote?: string,
): Incident => {
  if (!canChangeStatus(incident.status, newStatus)) return incident;

  const history = incident.statusHistory ?? [];
  const changedAt = now.toISOString();
  const note = newStatus === 'resolved' ? resolutionNote?.trim() || undefined : undefined;

  return {
    ...incident,
    status: newStatus,
    updatedAt: changedAt,
    resolvedAt: newStatus === 'resolved' ? changedAt : undefined,
    resolutionNote: note,
    statusHistory: [
      ...history,
      {
        id: `history-${String(history.length + 1).padStart(3, '0')}`,
        previousStatus: incident.status,
        newStatus,
        changedAt,
        triggeredBy: 'user',
        ...(note && { note }),
      },
    ],
  };
};
