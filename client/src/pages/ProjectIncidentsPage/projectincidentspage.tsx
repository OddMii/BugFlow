import { useParams } from 'react-router-dom';
import ProjectPageLayout from '../../features/projects/component/ProjectPageLayout/ProjectPageLayout';
import ProjectNotFound from '../../features/projects/component/ProjectNotFound/ProjectNotFound';
import IncidentsPanel from '../../features/incidents/component/IncidentsPanel/IncidentsPanel';
import useProjects from '../../features/projects/hooks/useProjects';
import projectsData from '../data/projects.json';
import type { Project } from '../types/project.types';

const initialProjects = projectsData as Project[];

const ProjectIncidentsPage = () => {
  const { projectId } = useParams();
  const { projects } = useProjects(initialProjects);
  const project = projects.find((item) => item.id === projectId);

  if (!project) return <ProjectNotFound />;

  return (
    <ProjectPageLayout project={project}>
      <IncidentsPanel key={project.id} projectId={project.id} environments={project.environments} />
    </ProjectPageLayout>
  );
};

export default ProjectIncidentsPage;
