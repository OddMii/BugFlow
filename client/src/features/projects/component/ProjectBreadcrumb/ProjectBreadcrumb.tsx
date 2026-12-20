import { Link } from 'react-router-dom';
import { Nav, List } from './ProjectBreadcrumb.styled';
import { PATHS, getProjectDetailsPath, getProjectIncidentsPath } from '../../../../routes/paths';
import type { Project } from '../../../../pages/types/project.types';

interface Props {
  projectName: Project['name'];
  // Project name -> Incidents -> Bug title. label is for future use of breadcrumbs
  child?: { projectId: Project['id']; label?: string };
}

const ProjectBreadcrumb = ({ projectName, child }: Props) => (
  <Nav aria-label="Breadcrumb">
    <List>
      <li>
        <Link to={PATHS.projects}>Projects</Link>
      </li>
      <li aria-hidden="true">&gt;</li>
      {child ? (
        <>
          <li>
            <Link to={getProjectDetailsPath(child.projectId)}>{projectName}</Link>
          </li>
          <li aria-hidden="true">&gt;</li>
          <li>
            <Link to={getProjectIncidentsPath(child.projectId)}>Incidents</Link>
          </li>
          {child.label && (
            <>
              <li aria-hidden="true">&gt;</li>
              <li aria-current="page">{child.label}</li>
            </>
          )}
        </>
      ) : (
        <li aria-current="page">{projectName}</li>
      )}
    </List>
  </Nav>
);

export default ProjectBreadcrumb;
