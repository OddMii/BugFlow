import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Page, TopRow } from './incidentdetailspage.styled';
import ProjectBreadcrumb from '../../features/projects/component/ProjectBreadcrumb/ProjectBreadcrumb';
import ProjectNotFound from '../../features/projects/component/ProjectNotFound/ProjectNotFound';
import IncidentDetails from '../../features/incidents/component/IncidentDetails/IncidentDetails';
import IncidentDetailsSkeleton from '../../features/incidents/component/IncidentDetailsSkeleton/IncidentDetailsSkeleton';
import IncidentNotFound from '../../features/incidents/component/IncidentNotFound/IncidentNotFound';
import BugReportForm from '../../features/incidents/component/BugReportForm/BugReportForm';
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog';
import SuccessDialog from '../../components/SuccessDialog/SuccessDialog';
import type { SuccessAction } from '../../components/SuccessDialog/SuccessDialog';
import ErrorDialog from '../../components/ErrorDialog/ErrorDialog';
import RefreshNotice from '../../components/RefreshNotice/RefreshNotice';
import PageStatus from '../../components/PageStatus/PageStatus';
import useProject from '../../features/projects/hooks/useProject';
import useIncident from '../../features/incidents/hooks/useIncident';
import useIncidents from '../../features/incidents/hooks/useIncidents';
import { addIncidentCode } from '../../features/incidents/utils/getProjectIncidents';
import useApiError from '../../hooks/useApiError';
import { getProjectIncidentsPath } from '../../routes/paths';
import type { IncidentStatus } from '../../features/incidents/types/incident.types';

const IncidentDetailsPage = () => {
  const { projectId = '', incidentId = '' } = useParams();
  const projectState = useProject(projectId);
  const navigate = useNavigate();
  const incidentState = useIncident(incidentId);
  const { editIncident, updateIncidentStatus, deleteIncident, reload: reloadIncidents } = useIncidents(projectId);
  const { error, attempt, clearError, retry } = useApiError(() => {
    incidentState.reload();
    reloadIncidents();
  });
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [success, setSuccess] = useState<{ title: string; action: SuccessAction }>();
  const { project } = projectState;
  // An incident of another project counts as not found, as it did when the incidents came from the project's list.
  const incident = incidentState.incident?.projectId === projectId ? addIncidentCode(incidentState.incident) : undefined;

  const closeSuccess = () => {
    const wasDeleted = success?.action === 'deleted';
    setSuccess(undefined);
    if (wasDeleted) navigate(getProjectIncidentsPath(projectId));
  };

  if (success?.action === 'deleted') {
    return <SuccessDialog subject="bug" name={success.title} action={success.action} onClose={closeSuccess} />;
  }

  if (projectState.isNotFound) return <ProjectNotFound />;
  const failed = projectState.status === 'error' ? projectState : incidentState.status === 'error' && !incidentState.isNotFound ? incidentState : undefined;
  if (failed) {
    const retry = () => {
      projectState.reload();
      incidentState.reload();
    };
    return <PageStatus isLoading={false} error={failed.error} onRetry={retry} />;
  }
  if (!project || incidentState.status === 'loading') {
    return <PageStatus isLoading error={undefined} onRetry={projectState.reload} skeleton={<IncidentDetailsSkeleton />} />;
  }

  const changeStatus = (id: string, status: IncidentStatus, resolutionNote?: string) =>
    attempt(() => updateIncidentStatus(id, status, resolutionNote).then(() => true), { retryable: true });

  return (
    <Page>
      <TopRow>
        <ProjectBreadcrumb projectName={project.name} child={{ projectId: project.id, label: incident?.code }} />
        <RefreshNotice isVisible={incidentState.isRefreshFailed} />
      </TopRow>
      {incident ? (
        <IncidentDetails
          key={incident.id}
          incident={incident}
          environments={project.environments}
          onEdit={() => setIsEditing(true)}
          onDelete={() => setIsDeleting(true)}
          onResolve={(resolutionNote) => changeStatus(incident.id, 'resolved', resolutionNote)}
          onReopen={() => changeStatus(incident.id, 'open')}
          onStatusChange={(status) => changeStatus(incident.id, status)}
        />
      ) : (
        <IncidentNotFound projectId={projectId} />
      )}
      {incident && isEditing && (
        <BugReportForm
          incident={incident}
          environments={project.environments}
          onSubmit={async (draft) => {
            if (!(await attempt(() => editIncident(incident.id, draft).then(() => true)))) return;
            setIsEditing(false);
            setSuccess({ title: draft.title.trim(), action: 'edited' });
          }}
          onClose={() => setIsEditing(false)}
        />
      )}
      {incident && isDeleting && (
        <ConfirmDialog
          message={`Do you want to delete ${incident.title}?`}
          confirmLabel="Delete"
          onCancel={() => setIsDeleting(false)}
          onConfirm={async () => {
            await attempt(
              async () => {
                await deleteIncident(incident.id);
                setSuccess({ title: incident.title, action: 'deleted' });
              },
              { retryable: true },
            );
            setIsDeleting(false);
          }}
        />
      )}
      {success && <SuccessDialog subject="bug" name={success.title} action={success.action} onClose={closeSuccess} />}
      {error && <ErrorDialog message={error} onClose={clearError} onRetry={retry} />}
    </Page>
  );
};

export default IncidentDetailsPage;
