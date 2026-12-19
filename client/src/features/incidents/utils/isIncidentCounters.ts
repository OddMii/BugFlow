import type { IncidentCounters } from '../types/incident.types';

export const isIncidentCounters = (value: unknown): value is IncidentCounters =>
  typeof value === 'object' &&
  value !== null &&
  !Array.isArray(value) &&
  Object.values(value).every((number) => Number.isInteger(number) && Number(number) > 0);
