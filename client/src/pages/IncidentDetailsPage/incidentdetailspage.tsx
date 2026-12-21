import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Page } from './incidentdetailspage.styled';
import ProjectBreadcrumb from '../../features/projects/component/ProjectBreadcrumb/ProjectBreadcrumb';
import ProjectNotFound from '../../features/projects/component/ProjectNotFound/ProjectNotFound';
import IncidentDetails from '../../features/incidents/component/IncidentDetails/IncidentDetails';
import BugReportForm from '../../features/incidents/component/BugReportForm/BugReportForm';
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog';
import SuccessDialog from '../../components/SuccessDialog/SuccessDialog';
import type { SuccessAction } from '../../components/SuccessDialog/SuccessDialog';
import ErrorDialog from '../../components/ErrorDialog/ErrorDialog';
import PageStatus from '../../components/PageStatus/PageStatus';
import useProjects from '../../features/projects/hooks/useProjects';
import useIncidents from '../../features/incidents/hooks/useIncidents';
import useApiError from '../../hooks/useApiError';
import { getProjectIncidentsPath } from '../../routes/paths';
import type { IncidentStatus } from '../../features/incidents/types/incident.types';

const IncidentDetailsPage = () => {
  const { projectId = '', incidentId } = useParams();
  const projectsState = useProjects();
  const navigate = useNavigate();
  const incidentsState = useIncidents(projectId);
  const { error, attempt, clearError } = useApiError();
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [success, setSuccess] = useState<{ title: string; action: SuccessAction }>();
  const { incidents, editIncident, updateIncidentStatus, deleteIncident } = incidentsState;
  const project = projectsState.projects.find((item) => item.id === projectId);
  const incident = incidents.find((item) => item.id === incidentId);

  const failed = projectsState.status === 'error' ? projectsState : incidentsState.status === 'error' ? incidentsState : undefined;
  if (failed) {
    const retry = () => {
      projectsState.reload();
      incidentsState.reload();
    };
    return <PageStatus isLoading={false} error={failed.error} onRetry={retry} />;
  }
  if (projectsState.status === 'loading' || incidentsState.status === 'loading') {
    return <PageStatus isLoading error={undefined} onRetry={projectsState.reload} />;
  }
  if (!project) return <ProjectNotFound />;

  const closeSuccess = () => {
    const wasDeleted = success?.action === 'deleted';
    setSuccess(undefined);
    if (wasDeleted) navigate(getProjectIncidentsPath(project.id));
  };

  const changeStatus = (id: string, status: IncidentStatus, resolutionNote?: string) =>
    attempt(() => updateIncidentStatus(id, status, resolutionNote).then(() => true));

  return (
    <Page>
      <ProjectBreadcrumb projectName={project.name} child={{ projectId: project.id, label: incident?.code }} />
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
        success?.action !== 'deleted' && <p>Incident not found.</p>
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
            const isDeleted = await attempt(() => deleteIncident(incident.id).then(() => true));
            setIsDeleting(false);
            if (isDeleted) setSuccess({ title: incident.title, action: 'deleted' });
          }}
        />
      )}
      {success && <SuccessDialog subject="bug" name={success.title} action={success.action} onClose={closeSuccess} />}
      {error && <ErrorDialog message={error} onClose={clearError} />}
    </Page>
  );
};

export default IncidentDetailsPage;
