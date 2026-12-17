import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ProjectPageLayout from '../../features/projects/component/ProjectPageLayout/ProjectPageLayout';
import ProjectNotFound from '../../features/projects/component/ProjectNotFound/ProjectNotFound';
import ProjectSettings from '../../features/projects/component/ProjectSettings/ProjectSettings';
import DeleteProject from '../../features/projects/component/DeleteProject/DeleteProject';
import ProjectSuccess from '../../features/projects/component/ProjectSuccess/ProjectSuccess';
import type { ProjectAction } from '../../features/projects/component/ProjectSuccess/ProjectSuccess';
import useProjects from '../../features/projects/hooks/useProjects';
import projectsData from '../data/projects.json';
import type { Project } from '../types/project.types';
import { PATHS } from '../../routes/paths';

const initialProjects = projectsData as Project[];

const ProjectSettingsPage = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { projects, updateProject, deleteProject } = useProjects(initialProjects);
  const [isDeleting, setIsDeleting] = useState(false);
  const [success, setSuccess] = useState<{ projectName: Project['name']; action: ProjectAction }>();
  const project = projects.find((item) => item.id === projectId);

  const closeSuccess = () => {
    const wasDeleted = success?.action === 'deleted';
    setSuccess(undefined);
    if (wasDeleted) navigate(PATHS.projects);
  };

  const successDialog = success && (
    <ProjectSuccess projectName={success.projectName} action={success.action} onClose={closeSuccess} />
  );

  if (!project) return successDialog || <ProjectNotFound />;

  return (
    <ProjectPageLayout project={project}>
      <ProjectSettings
        key={project.updatedAt}
        project={project}
        existingNames={projects.filter((item) => item.id !== project.id).map((item) => item.name)}
        onSave={(updated) => {
          updateProject(updated);
          setSuccess({ projectName: updated.name, action: 'edited' });
        }}
        onDelete={() => setIsDeleting(true)}
      />
      {isDeleting && (
        <DeleteProject
          projectName={project.name}
          onCancel={() => setIsDeleting(false)}
          onConfirm={() => {
            deleteProject(project.id);
            setIsDeleting(false);
            setSuccess({ projectName: project.name, action: 'deleted' });
          }}
        />
      )}
      {successDialog}
    </ProjectPageLayout>
  );
};

export default ProjectSettingsPage;
