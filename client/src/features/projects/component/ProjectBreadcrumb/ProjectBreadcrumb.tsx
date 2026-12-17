import { Link } from 'react-router-dom';
import { Nav, List } from './ProjectBreadcrumb.styled';
import { PATHS } from '../../../../routes/paths';
import type { Project } from '../../../../pages/types/project.types';

interface Props {
  projectName: Project['name'];
}

const ProjectBreadcrumb = ({ projectName }: Props) => (
  <Nav aria-label="Breadcrumb">
    <List>
      <li>
        <Link to={PATHS.projects}>Projects</Link>
      </li>
      <li aria-hidden="true">&gt;</li>
      <li aria-current="page">{projectName}</li>
    </List>
  </Nav>
);

export default ProjectBreadcrumb;
