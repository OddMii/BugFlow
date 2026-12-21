import { useParams } from 'react-router-dom';
import ProjectPageLayout from '../../features/projects/component/ProjectPageLayout/ProjectPageLayout';
import ProjectNotFound from '../../features/projects/component/ProjectNotFound/ProjectNotFound';
import ProjectOverview from '../../features/projects/component/ProjectOverview/ProjectOverview';
import PageStatus from '../../components/PageStatus/PageStatus';
import useProjects from '../../features/projects/hooks/useProjects';

const ProjectDetailsPage = () => {
  const { projectId } = useParams();
  const { projects, status, error, reload } = useProjects();
  const project = projects.find((item) => item.id === projectId);

  if (status !== 'ready') return <PageStatus isLoading={status === 'loading'} error={error} onRetry={reload} />;
  if (!project) return <ProjectNotFound />;

  return (
    <ProjectPageLayout project={project}>
      <ProjectOverview project={project} />
    </ProjectPageLayout>
  );
};

export default ProjectDetailsPage;
