import type { IncidentSortKey } from '../constants/incidentSortOptions';
import type { Incident } from '../types/incident.types';

const byDate = (field: 'createdAt' | 'updatedAt') => (a: Incident, b: Incident) =>
  Date.parse(a[field]) - Date.parse(b[field]);

const byTitle = (a: Incident, b: Incident) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });

const sortIncidents = <Item extends Incident>(incidents: Item[], sort: IncidentSortKey): Item[] => {
  const copy = [...incidents];
  switch (sort) {
    case 'updated':
      return copy.sort((a, b) => byDate('updatedAt')(b, a));
    case 'newest':
      return copy.sort((a, b) => byDate('createdAt')(b, a));
    case 'oldest':
      return copy.sort(byDate('createdAt'));
    case 'name-asc':
      return copy.sort(byTitle);
    case 'name-desc':
      return copy.sort((a, b) => byTitle(b, a));
  }
};

export default sortIncidents;
