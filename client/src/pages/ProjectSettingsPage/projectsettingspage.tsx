import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ProjectPageLayout from '../../features/projects/component/ProjectPageLayout/ProjectPageLayout';
import ProjectNotFound from '../../features/projects/component/ProjectNotFound/ProjectNotFound';
import ProjectSettings from '../../features/projects/component/ProjectSettings/ProjectSettings';
import DeleteProject from '../../features/projects/component/DeleteProject/DeleteProject';
import SuccessDialog from '../../components/SuccessDialog/SuccessDialog';
import type { SuccessAction } from '../../components/SuccessDialog/SuccessDialog';
import ErrorDialog from '../../components/ErrorDialog/ErrorDialog';
import PageStatus from '../../components/PageStatus/PageStatus';
import useProjects from '../../features/projects/hooks/useProjects';
import useProjectIncidentCount from '../../features/incidents/hooks/useProjectIncidentCount';
import useApiError from '../../hooks/useApiError';
import type { Project } from '../types/project.types';
import { PATHS } from '../../routes/paths';

const ProjectSettingsPage = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { projects, status, error: loadError, reload, updateProject, deleteProject } = useProjects();
  const { countProjectIncidents } = useProjectIncidentCount();
  const { error, attempt, clearError } = useApiError();
  const [incidentCountToDelete, setIncidentCountToDelete] = useState<number>();
  const [success, setSuccess] = useState<{ projectName: Project['name']; action: SuccessAction }>();
  const project = projects.find((item) => item.id === projectId);

  const closeSuccess = () => {
    const wasDeleted = success?.action === 'deleted';
    setSuccess(undefined);
    if (wasDeleted) navigate(PATHS.projects);
  };

  const successDialog = success && (
    <SuccessDialog subject="project" name={success.projectName} action={success.action} onClose={closeSuccess} />
  );
  const errorDialog = error && <ErrorDialog message={error} onClose={clearError} />;

  if (status !== 'ready') return <PageStatus isLoading={status === 'loading'} error={loadError} onRetry={reload} />;
  if (!project) return successDialog || <ProjectNotFound />;

  // Resolves to the project the server stored (new environments get their real ids), or to undefined when saving failed.
  const saveProject = async (updated: Project) => {
    const saved = await attempt(() => updateProject(updated));
    if (saved) setSuccess({ projectName: saved.name, action: 'edited' });
    return saved;
  };

  const askToDelete = async () => {
    const count = await attempt(() => countProjectIncidents(project.id));
    if (count !== undefined) setIncidentCountToDelete(count);
  };

  const confirmDelete = async () => {
    const isDeleted = await attempt(async () => {
      await deleteProject(project.id);
      return true;
    });
    setIncidentCountToDelete(undefined);
    if (isDeleted) setSuccess({ projectName: project.name, action: 'deleted' });
  };

  return (
    <ProjectPageLayout project={project}>
      <ProjectSettings
        key={project.id}
        project={project}
        existingNames={projects.filter((item) => item.id !== project.id).map((item) => item.name)}
        onSave={saveProject}
        onDelete={askToDelete}
      />
      {incidentCountToDelete !== undefined && (
        <DeleteProject
          projectName={project.name}
          incidentCount={incidentCountToDelete}
          onCancel={() => setIncidentCountToDelete(undefined)}
          onConfirm={confirmDelete}
        />
      )}
      {successDialog}
      {errorDialog}
    </ProjectPageLayout>
  );
};

export default ProjectSettingsPage;
