import type { EventStats, ProjectEvent } from '../types/event.types';

export const isProjectEvent = (value: unknown): value is ProjectEvent => {
  if (typeof value !== 'object' || value === null) return false;
  const event = value as Record<string, unknown>;
  return (
    ['id', 'projectId', 'type', 'message', 'timestamp', 'receivedAt'].every((field) => typeof event[field] === 'string') &&
    (event.environment === undefined || typeof event.environment === 'string') &&
    (event.service === undefined || typeof event.service === 'string') &&
    (event.incidentId === undefined || typeof event.incidentId === 'string') &&
    (event.incidentNumber === undefined || typeof event.incidentNumber === 'number')
  );
};

export const isProjectEventList = (value: unknown): value is ProjectEvent[] => Array.isArray(value) && value.every(isProjectEvent);

export const isEventStats = (value: unknown): value is EventStats => {
  if (typeof value !== 'object' || value === null) return false;
  const stats = value as Record<string, unknown>;
  return (
    typeof stats.totalEvents === 'number' &&
    typeof stats.activeApiKeys === 'number' &&
    (stats.lastEventReceivedAt === null || typeof stats.lastEventReceivedAt === 'string') &&
    (stats.connectionStatus === 'offline' || stats.connectionStatus === 'awaiting_first_event' || stats.connectionStatus === 'connected')
  );
};
