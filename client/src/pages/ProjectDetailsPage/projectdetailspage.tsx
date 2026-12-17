import { useParams } from 'react-router-dom';
import ProjectPageLayout from '../../features/projects/component/ProjectPageLayout/ProjectPageLayout';
import ProjectNotFound from '../../features/projects/component/ProjectNotFound/ProjectNotFound';
import ProjectOverview from '../../features/projects/component/ProjectOverview/ProjectOverview';
import useProjects from '../../features/projects/hooks/useProjects';
import projectsData from '../data/projects.json';
import type { Project } from '../types/project.types';

const initialProjects = projectsData as Project[];

const ProjectDetailsPage = () => {
  const { projectId } = useParams();
  const { projects } = useProjects(initialProjects);
  const project = projects.find((item) => item.id === projectId);

  if (!project) return <ProjectNotFound />;

  return (
    <ProjectPageLayout project={project}>
      <ProjectOverview project={project} />
    </ProjectPageLayout>
  );
};

export default ProjectDetailsPage;
