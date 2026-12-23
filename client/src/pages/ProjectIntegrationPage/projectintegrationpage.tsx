import { useParams } from 'react-router-dom';
import ProjectPageLayout from '../../features/projects/component/ProjectPageLayout/ProjectPageLayout';
import ProjectNotFound from '../../features/projects/component/ProjectNotFound/ProjectNotFound';
import ApiKeysPanel from '../../features/apiKeys/component/ApiKeysPanel/ApiKeysPanel';
import PageStatus from '../../components/PageStatus/PageStatus';
import useProject from '../../features/projects/hooks/useProject';

const ProjectIntegrationPage = () => {
  const { projectId = '' } = useParams();
  const { project, status, error, isNotFound, reload } = useProject(projectId);

  if (isNotFound) return <ProjectNotFound />;
  if (!project) return <PageStatus isLoading={status === 'loading'} error={error} onRetry={reload} />;

  return (
    <ProjectPageLayout project={project}>
      <ApiKeysPanel key={project.id} projectId={project.id} />
    </ProjectPageLayout>
  );
};

export default ProjectIntegrationPage;
