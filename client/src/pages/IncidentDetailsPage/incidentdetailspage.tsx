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
import useProjects from '../../features/projects/hooks/useProjects';
import useIncidents from '../../features/incidents/hooks/useIncidents';
import { getProjectIncidentsPath } from '../../routes/paths';
import projectsData from '../data/projects.json';
import type { Project } from '../types/project.types';

const initialProjects = projectsData as Project[];

const IncidentDetailsPage = () => {
  const { projectId = '', incidentId } = useParams();
  const { projects } = useProjects(initialProjects);
  const navigate = useNavigate();
  const { incidents, editIncident, updateIncidentStatus, deleteIncident } = useIncidents(projectId);
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [success, setSuccess] = useState<{ title: string; action: SuccessAction }>();
  const project = projects.find((item) => item.id === projectId);
  const incident = incidents.find((item) => item.id === incidentId);

  if (!project) return <ProjectNotFound />;

  const closeSuccess = () => {
    const wasDeleted = success?.action === 'deleted';
    setSuccess(undefined);
    if (wasDeleted) navigate(getProjectIncidentsPath(project.id));
  };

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
          onResolve={(resolutionNote) => updateIncidentStatus(incident.id, 'resolved', resolutionNote)}
          onReopen={() => updateIncidentStatus(incident.id, 'open')}
          onStatusChange={(status) => updateIncidentStatus(incident.id, status)}
        />
      ) : (
        success?.action !== 'deleted' && <p>Incident not found.</p>
      )}
      {incident && isEditing && (
        <BugReportForm
          incident={incident}
          environments={project.environments}
          onSubmit={(draft) => {
            editIncident(incident.id, draft);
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
          onConfirm={() => {
            deleteIncident(incident.id);
            setIsDeleting(false);
            setSuccess({ title: incident.title, action: 'deleted' });
          }}
        />
      )}
      {success && <SuccessDialog subject="bug" name={success.title} action={success.action} onClose={closeSuccess} />}
    </Page>
  );
};

export default IncidentDetailsPage;
