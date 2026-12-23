import { expectShape, request } from '../../../api/apiClient';
import { isEventStats, isProjectEventList } from '../utils/isEvent';
import type { EventStats, ProjectEvent } from '../types/event.types';

export const RECENT_EVENTS_LIMIT = 5;

export const listRecentEvents = async (projectId: ProjectEvent['projectId']): Promise<ProjectEvent[]> =>
  expectShape(await request(`/projects/${projectId}/events`, { query: { limit: String(RECENT_EVENTS_LIMIT) } }), isProjectEventList);

export const getEventStats = async (projectId: ProjectEvent['projectId']): Promise<EventStats> =>
  expectShape(await request(`/projects/${projectId}/events/stats`), isEventStats);
