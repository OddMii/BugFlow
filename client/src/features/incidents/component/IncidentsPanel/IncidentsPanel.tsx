import { useState } from 'react';
import { Header, Title, Subtitle, ReportButton } from './IncidentsPanel.styled';
import BugReportForm from '../BugReportForm/BugReportForm';
import IncidentList from '../IncidentList/IncidentList';
import IncidentStats from '../IncidentStats/IncidentStats';
import IncidentToolbar from '../IncidentToolbar/IncidentToolbar';
import IncidentsEmpty from '../IncidentsEmpty/IncidentsEmpty';
import ConfirmDialog from '../../../../components/ConfirmDialog/ConfirmDialog';
import SuccessDialog from '../../../../components/SuccessDialog/SuccessDialog';
import type { SuccessAction } from '../../../../components/SuccessDialog/SuccessDialog';
import useIncidents from '../../hooks/useIncidents';
import useIncidentFilters from '../../hooks/useIncidentFilters';
import type { NumberedIncident } from '../../utils/getProjectIncidents';
import type { Environment } from '../../../../types/environment.types';

interface Props {
  projectId: string;
  environments: Environment[];
}

const IncidentsPanel = ({ projectId, environments }: Props) => {
  const { incidents, addIncident, editIncident, updateIncidentStatus, deleteIncident } = useIncidents(projectId);
  const { filters, changeFilters, clearFilters, sort, setSort, visibleIncidents } = useIncidentFilters(incidents, environments);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editing, setEditing] = useState<NumberedIncident>();
  const [deleting, setDeleting] = useState<NumberedIncident>();
  const [success, setSuccess] = useState<{ title: string; action: SuccessAction }>();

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
        <IncidentList
          incidents={visibleIncidents}
          environments={environments}
          onEdit={setEditing}
          onStatusChange={(incident, status, resolutionNote) => updateIncidentStatus(incident.id, status, resolutionNote)}
          onDelete={setDeleting}
        />
      )}
      {isFormOpen && (
        <BugReportForm
          environments={environments}
          onSubmit={(draft) => {
            addIncident(draft);
            setSuccess({ title: draft.title.trim(), action: 'created' });
            setIsFormOpen(false);
          }}
          onClose={() => setIsFormOpen(false)}
        />
      )}
      {editing && (
        <BugReportForm
          incident={editing}
          environments={environments}
          onSubmit={(draft) => {
            editIncident(editing.id, draft);
            setEditing(undefined);
            setSuccess({ title: draft.title.trim(), action: 'edited' });
          }}
          onClose={() => setEditing(undefined)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          message={`Do you want to delete ${deleting.title}?`}
          confirmLabel="Delete"
          onCancel={() => setDeleting(undefined)}
          onConfirm={() => {
            deleteIncident(deleting.id);
            setDeleting(undefined);
            setSuccess({ title: deleting.title, action: 'deleted' });
          }}
        />
      )}
      {success && <SuccessDialog subject="bug" name={success.title} action={success.action} onClose={() => setSuccess(undefined)} />}
    </section>
  );
};

export default IncidentsPanel;
