import type { Incident } from '../types/incident.types';

// A manual report has no events, so it counts as one occurrence at the time it was created.
export const getOccurrences = ({ occurrenceCount, firstSeenAt, lastSeenAt, createdAt }: Incident) => ({
  count: occurrenceCount ?? 1,
  firstSeenAt: firstSeenAt ?? createdAt,
  lastSeenAt: lastSeenAt ?? createdAt,
});
