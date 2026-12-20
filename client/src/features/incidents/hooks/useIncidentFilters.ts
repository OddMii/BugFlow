import { useState } from 'react';
import { DEFAULT_INCIDENT_SORT } from '../constants/incidentSortOptions';
import type { IncidentSortKey } from '../constants/incidentSortOptions';
import { DEFAULT_INCIDENT_FILTERS, filterIncidents } from '../utils/filterIncidents';
import type { IncidentFilters } from '../utils/filterIncidents';
import sortIncidents from '../utils/sortIncidents';
import type { Incident } from '../types/incident.types';
import type { Environment } from '../../../types/environment.types';

const useIncidentFilters = <Item extends Incident>(incidents: Item[], environments: Environment[]) => {
  const [filters, setFilters] = useState<IncidentFilters>(DEFAULT_INCIDENT_FILTERS);
  const [sort, setSort] = useState<IncidentSortKey>(DEFAULT_INCIDENT_SORT);

  const changeFilters = (changes: Partial<IncidentFilters>) => setFilters((current) => ({ ...current, ...changes }));

  const clearFilters = () => {
    setFilters(DEFAULT_INCIDENT_FILTERS);
    setSort(DEFAULT_INCIDENT_SORT);
  };

  const visibleIncidents = sortIncidents(filterIncidents(incidents, filters, environments), sort);

  return { filters, changeFilters, clearFilters, sort, setSort, visibleIncidents };
};

export default useIncidentFilters;
