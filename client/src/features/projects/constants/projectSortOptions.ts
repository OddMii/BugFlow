export const PROJECT_SORT_OPTIONS = [
  { value: 'updated', label: 'Last updated' },
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'name-asc', label: 'Name: A–Z' },
  { value: 'name-desc', label: 'Name: Z–A' },
] as const;

export type ProjectSortKey = (typeof PROJECT_SORT_OPTIONS)[number]['value'];

export const DEFAULT_PROJECT_SORT: ProjectSortKey = 'updated';
