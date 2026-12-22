import type { Incident, IncidentStatus, IncidentStatusChange } from '../types/incident.types';

export type ActivityKind = 'created' | 'investigating' | 'resolved' | 'reopened' | 'opened';

export interface ActivityEvent {
  id: string;
  kind: ActivityKind;
  at: string;
  previousStatus?: IncidentStatus;
  newStatus?: IncidentStatus;
  note?: string;
}

const getKind = ({ previousStatus, newStatus }: IncidentStatusChange): ActivityKind => {
  if (newStatus !== 'open') return newStatus;
  return previousStatus === 'resolved' ? 'reopened' : 'opened';
};

export const getActivityEvents = (incident: Incident): ActivityEvent[] => {
  const history = incident.statusHistory ?? [];
  const changes = history.map((change, index): ActivityEvent => {
    const isCurrentResolution = index === history.length - 1 && incident.status === 'resolved';

    return {
      id: change.id,
      kind: getKind(change),
      at: change.changedAt,
      previousStatus: change.previousStatus,
      newStatus: change.newStatus,
      note: change.note ?? (isCurrentResolution ? incident.resolutionNote : undefined),
    };
  });

  return [...changes.reverse(), { id: 'created', kind: 'created', at: incident.createdAt }];
};
