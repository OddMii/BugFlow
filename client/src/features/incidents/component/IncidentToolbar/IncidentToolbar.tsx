import type { ChangeEvent } from 'react';
import { Toolbar, Search, SearchIcon, Input, Menus } from './IncidentToolbar.styled';
import SelectMenu from '../../../../components/SelectMenu/SelectMenu';
import { INCIDENT_SORT_OPTIONS } from '../../constants/incidentSortOptions';
import type { IncidentSortKey } from '../../constants/incidentSortOptions';
import { CATEGORY_OPTIONS, SEVERITY_OPTIONS, STATUS_OPTIONS } from '../../constants/bugReportOptions';
import { ALL, UNKNOWN_ENVIRONMENT } from '../../utils/filterIncidents';
import type { IncidentFilters } from '../../utils/filterIncidents';
import type { BugCategory, BugSeverity } from '../../types/bugReport.types';
import type { IncidentStatus } from '../../types/incident.types';
import type { Environment } from '../../../../types/environment.types';

interface Props {
  filters: IncidentFilters;
  onFiltersChange: (changes: Partial<IncidentFilters>) => void;
  sort: IncidentSortKey;
  onSortChange: (sort: IncidentSortKey) => void;
  environments: Environment[];
}

const statusOptions: { value: IncidentStatus | typeof ALL; label: string }[] = [
  { value: ALL, label: 'All statuses' },
  ...STATUS_OPTIONS.map((status) => ({ value: status, label: status.charAt(0).toUpperCase() + status.slice(1) })),
];

const severityOptions: { value: BugSeverity | typeof ALL; label: string }[] = [
  { value: ALL, label: 'All severities' },
  ...SEVERITY_OPTIONS.map((severity) => ({ value: severity, label: severity })),
];

const categoryOptions: { value: BugCategory | typeof ALL; label: string }[] = [
  { value: ALL, label: 'All categories' },
  ...CATEGORY_OPTIONS.map((category) => ({ value: category, label: category })),
];

const IncidentToolbar = ({ filters, onFiltersChange, sort, onSortChange, environments }: Props) => {
  const environmentOptions = [
    { value: ALL, label: 'All environments' },
    ...environments.map((environment) => ({ value: environment.id, label: environment.name })),
    { value: UNKNOWN_ENVIRONMENT, label: 'Unknown / Not specified' },
  ];

  // The button shows only the filter's name until a value is chosen.
  const renderFilter = <Value extends string>(
    name: string,
    options: { value: Value; label: string }[],
    value: Value,
    onChange: (value: Value) => void,
  ) => {
    const chosen = value === ALL ? undefined : options.find((option) => option.value === value);
    const text = chosen ? `${name}: ${chosen.label}` : name;

    return (
      <SelectMenu
        options={options}
        value={value}
        onChange={onChange}
        menuLabel={name}
        triggerLabel={text}
        triggerText={text}
        width="100%"
      />
    );
  };

  const sortLabel = `Sort by: ${INCIDENT_SORT_OPTIONS.find((option) => option.value === sort)?.label}`;

  return (
    <Toolbar>
      <Search role="search">
        <SearchIcon aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </SearchIcon>
        <Input
          type="search"
          aria-label="Search incidents"
          placeholder="Search incidents..."
          value={filters.search}
          onChange={(event: ChangeEvent<HTMLInputElement>) => onFiltersChange({ search: event.target.value })}
        />
      </Search>
      <Menus>
        {renderFilter('Status', statusOptions, filters.status, (status) => onFiltersChange({ status }))}
        {renderFilter('Severity', severityOptions, filters.severity, (severity) => onFiltersChange({ severity }))}
        {renderFilter('Category', categoryOptions, filters.category, (category) => onFiltersChange({ category }))}
        {renderFilter('Environment', environmentOptions, filters.environment, (environment) => onFiltersChange({ environment }))}
        <SelectMenu
          options={INCIDENT_SORT_OPTIONS}
          value={sort}
          onChange={onSortChange}
          menuLabel="Sort by"
          triggerLabel={sortLabel}
          triggerText={sortLabel}
          width="100%"
        />
      </Menus>
    </Toolbar>
  );
};

export default IncidentToolbar;
