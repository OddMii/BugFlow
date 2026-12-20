export const INCIDENT_SORT_OPTIONS = [
  { value: 'updated', label: 'Last updated' },
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'name-asc', label: 'Name: A–Z' },
  { value: 'name-desc', label: 'Name: Z–A' },
] as const;

export type IncidentSortKey = (typeof INCIDENT_SORT_OPTIONS)[number]['value'];

export const DEFAULT_INCIDENT_SORT: IncidentSortKey = 'updated';
