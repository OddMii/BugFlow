import { CATEGORY_OPTIONS, SEVERITY_OPTIONS, STATUS_OPTIONS } from '../constants/bugReportOptions';
import type { StoredIncident } from '../types/incident.types';

const isOneOf = (options: readonly string[], value: unknown) => typeof value === 'string' && options.includes(value);

const isStatusChange = (value: unknown) => {
  if (typeof value !== 'object' || value === null) return false;
  const change = value as Record<string, unknown>;
  return (
    typeof change.id === 'string' &&
    isOneOf(STATUS_OPTIONS, change.previousStatus) &&
    isOneOf(STATUS_OPTIONS, change.newStatus) &&
    typeof change.changedAt === 'string' &&
    (change.note === undefined || typeof change.note === 'string')
  );
};

const isIncident = (value: unknown): value is StoredIncident => {
  if (typeof value !== 'object' || value === null) return false;
  const incident = value as Record<string, unknown>;
  return (
    ['id', 'projectId', 'title', 'description', 'createdAt', 'updatedAt'].every(
      (key) => typeof incident[key] === 'string',
    ) &&
    ['stepsToReproduce', 'expectedBehavior', 'actualBehavior', 'affectedUrl', 'resolvedAt', 'resolutionNote'].every(
      (key) => incident[key] === undefined || typeof incident[key] === 'string',
    ) &&
    (incident.number === undefined || (Number.isInteger(incident.number) && Number(incident.number) > 0)) &&
    isOneOf(CATEGORY_OPTIONS, incident.category) &&
    isOneOf(SEVERITY_OPTIONS, incident.severity) &&
    isOneOf(STATUS_OPTIONS, incident.status) &&
    (incident.statusHistory === undefined ||
      (Array.isArray(incident.statusHistory) && incident.statusHistory.every(isStatusChange))) &&
    incident.source === 'manual' &&
    (incident.environmentId === null || typeof incident.environmentId === 'string')
  );
};

export const isIncidentList = (value: unknown): value is StoredIncident[] => Array.isArray(value) && value.every(isIncident);
