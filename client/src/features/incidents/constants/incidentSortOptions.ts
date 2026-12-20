export const INCIDENT_SORT_OPTIONS = [
  { value: 'updated', label: 'Last updated' },
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'severity-desc', label: 'Highest severity' },
  { value: 'severity-asc', label: 'Lowest severity' },
] as const;

export type IncidentSortKey = (typeof INCIDENT_SORT_OPTIONS)[number]['value'];

export const DEFAULT_INCIDENT_SORT: IncidentSortKey = 'updated';
