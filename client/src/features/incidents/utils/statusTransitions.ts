import type { IncidentStatus } from '../types/incident.types';

const STATUS_TRANSITIONS: Record<IncidentStatus, readonly IncidentStatus[]> = {
  open: ['investigating', 'resolved'],
  investigating: ['open', 'resolved'],
  resolved: ['open'],
};

export const getAllowedStatuses = (from: IncidentStatus): readonly IncidentStatus[] => STATUS_TRANSITIONS[from];

export const canChangeStatus = (from: IncidentStatus, to: IncidentStatus): boolean =>
  getAllowedStatuses(from).includes(to);
