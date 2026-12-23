// Cache keys of the events.
export const getRecentEventsKey = (projectId: string) => ['events', projectId, 'recent'] as const;
export const getEventStatsKey = (projectId: string) => ['events', projectId, 'stats'] as const;
