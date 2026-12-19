import { CATEGORY_OPTIONS, SEVERITY_OPTIONS } from '../constants/bugReportOptions';
import type { StoredIncident } from '../types/incident.types';

const isOneOf = (options: readonly string[], value: unknown) => typeof value === 'string' && options.includes(value);

const isIncident = (value: unknown): value is StoredIncident => {
  if (typeof value !== 'object' || value === null) return false;
  const incident = value as Record<string, unknown>;
  return (
    ['id', 'projectId', 'title', 'description', 'createdAt', 'updatedAt'].every(
      (key) => typeof incident[key] === 'string',
    ) &&
    ['stepsToReproduce', 'expectedBehavior', 'actualBehavior', 'affectedUrl'].every(
      (key) => incident[key] === undefined || typeof incident[key] === 'string',
    ) &&
    (incident.number === undefined || (Number.isInteger(incident.number) && Number(incident.number) > 0)) &&
    isOneOf(CATEGORY_OPTIONS, incident.category) &&
    isOneOf(SEVERITY_OPTIONS, incident.severity) &&
    incident.status === 'open' &&
    incident.source === 'manual' &&
    (incident.environmentId === null || typeof incident.environmentId === 'string')
  );
};

export const isIncidentList = (value: unknown): value is StoredIncident[] => Array.isArray(value) && value.every(isIncident);
