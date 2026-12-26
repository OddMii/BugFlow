import type { IncidentEventSort } from '../types/incident.types';

export const EVENTS_PER_PAGE = 10;

export const EVENT_SORT_OPTIONS: readonly { value: IncidentEventSort; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
];
