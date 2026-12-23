import { useParams } from 'react-router-dom';
import ProjectPageLayout from '../../features/projects/component/ProjectPageLayout/ProjectPageLayout';
import ProjectNotFound from '../../features/projects/component/ProjectNotFound/ProjectNotFound';
import ConnectionStatusCard from '../../features/events/component/ConnectionStatusCard/ConnectionStatusCard';
import ApiKeysPanel from '../../features/apiKeys/component/ApiKeysPanel/ApiKeysPanel';
import IntegrationGuide from '../../features/integration/component/IntegrationGuide/IntegrationGuide';
import RecentEvents from '../../features/events/component/RecentEvents/RecentEvents';
import getPublicApiUrl from '../../features/integration/utils/getPublicApiUrl';
import PageStatus from '../../components/PageStatus/PageStatus';
import useProject from '../../features/projects/hooks/useProject';

const ProjectIntegrationPage = () => {
  const { projectId = '' } = useParams();
  const { project, status, error, isNotFound, reload } = useProject(projectId);

  if (isNotFound) return <ProjectNotFound />;
  if (!project) return <PageStatus isLoading={status === 'loading'} error={error} onRetry={reload} />;

  return (
    <ProjectPageLayout project={project}>
      <ConnectionStatusCard key={project.id} projectId={project.id} />
      <ApiKeysPanel key={project.id} projectId={project.id} />
      <IntegrationGuide baseUrl={getPublicApiUrl()} />
      <RecentEvents key={project.id} projectId={project.id} />
    </ProjectPageLayout>
  );
};

export default ProjectIntegrationPage;
