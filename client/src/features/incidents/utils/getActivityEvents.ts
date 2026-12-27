import type { Incident, IncidentStatus, IncidentStatusChange } from '../types/incident.types';

export type ActivityKind = 'created' | 'investigating' | 'resolved' | 'reopened' | 'opened';

export type ActivityActor = NonNullable<IncidentStatusChange['triggeredBy']>;

export interface ActivityEvent {
  id: string;
  kind: ActivityKind;
  actor: ActivityActor;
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
      actor: change.triggeredBy ?? 'user',
      at: change.changedAt,
      previousStatus: change.previousStatus,
      newStatus: change.newStatus,
      note: change.note ?? (isCurrentResolution ? incident.resolutionNote : undefined),
    };
  });

  const creator: ActivityActor = incident.source === 'automatic' ? 'system' : 'user';

  return [...changes.reverse(), { id: 'created', kind: 'created', actor: creator, at: incident.createdAt }];
};
