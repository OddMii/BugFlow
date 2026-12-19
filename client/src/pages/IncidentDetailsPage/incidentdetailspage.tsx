import { Link, useParams } from 'react-router-dom';
import { Page, BackLink } from './incidentdetailspage.styled';
import ProjectNotFound from '../../features/projects/component/ProjectNotFound/ProjectNotFound';
import IncidentDetails from '../../features/incidents/component/IncidentDetails/IncidentDetails';
import useProjects from '../../features/projects/hooks/useProjects';
import useIncidents from '../../features/incidents/hooks/useIncidents';
import { getProjectIncidentsPath } from '../../routes/paths';
import projectsData from '../data/projects.json';
import type { Project } from '../types/project.types';

const initialProjects = projectsData as Project[];

const IncidentDetailsPage = () => {
  const { projectId = '', incidentId } = useParams();
  const { projects } = useProjects(initialProjects);
  const { incidents } = useIncidents(projectId);
  const project = projects.find((item) => item.id === projectId);
  const incident = incidents.find((item) => item.id === incidentId);

  if (!project) return <ProjectNotFound />;

  return (
    <Page>
      <BackLink>
        <Link to={getProjectIncidentsPath(project.id)}>← Back to incidents</Link>
      </BackLink>
      {incident ? (
        <IncidentDetails incident={incident} projectName={project.name} environments={project.environments} />
      ) : (
        <p>Incident not found.</p>
      )}
    </Page>
  );
};

export default IncidentDetailsPage;
