import { useState } from 'react';
import { Header, Title, Subtitle, ReportButton } from './IncidentsPanel.styled';
import BugReportForm from '../BugReportForm/BugReportForm';
import IncidentList from '../IncidentList/IncidentList';
import IncidentStats from '../IncidentStats/IncidentStats';
import IncidentToolbar from '../IncidentToolbar/IncidentToolbar';
import IncidentsEmpty from '../IncidentsEmpty/IncidentsEmpty';
import SuccessDialog from '../../../../components/SuccessDialog/SuccessDialog';
import useIncidents from '../../hooks/useIncidents';
import useIncidentFilters from '../../hooks/useIncidentFilters';
import type { Environment } from '../../../../types/environment.types';

interface Props {
  projectId: string;
  environments: Environment[];
}

const IncidentsPanel = ({ projectId, environments }: Props) => {
  const { incidents, addIncident } = useIncidents(projectId);
  const { filters, changeFilters, clearFilters, sort, setSort, visibleIncidents } = useIncidentFilters(incidents, environments);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [createdTitle, setCreatedTitle] = useState<string | null>(null);

  return (
    <section aria-labelledby="incidents-title">
      <Header>
        <div>
          <Title id="incidents-title">Incidents</Title>
          <Subtitle>Track and report issues in your project.</Subtitle>
        </div>
        <ReportButton type="button" onClick={() => setIsFormOpen(true)}>Report Bug +</ReportButton>
      </Header>
      <IncidentStats incidents={incidents} />
      <IncidentToolbar filters={filters} onFiltersChange={changeFilters} sort={sort} onSortChange={setSort} environments={environments} />
      {incidents.length > 0 && visibleIncidents.length === 0 ? (
        <IncidentsEmpty onClear={clearFilters} />
      ) : (
        <IncidentList incidents={visibleIncidents} />
      )}
      {isFormOpen && (
        <BugReportForm
          environments={environments}
          onSubmit={(draft) => {
            addIncident(draft);
            setCreatedTitle(draft.title.trim());
            setIsFormOpen(false);
          }}
          onClose={() => setIsFormOpen(false)}
        />
      )}
      {createdTitle !== null && <SuccessDialog subject="bug" name={createdTitle} action="created" onClose={() => setCreatedTitle(null)} />}
    </section>
  );
};

export default IncidentsPanel;
