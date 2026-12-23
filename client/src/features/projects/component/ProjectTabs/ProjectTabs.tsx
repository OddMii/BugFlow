import { NavLink } from 'react-router-dom';
import { Nav, List } from './ProjectTabs.styled';
import { getProjectDetailsPath, getProjectIncidentsPath, getProjectIntegrationPath, getProjectSettingsPath } from '../../../../routes/paths';
import type { Project } from '../../../../pages/types/project.types';

interface Props {
  projectId: Project['id'];
}

const ProjectTabs = ({ projectId }: Props) => (
  <Nav aria-label="Project sections">
    <List>
      <li>
        <NavLink to={getProjectDetailsPath(projectId)} end>Overview</NavLink>
      </li>
      <li>
        <NavLink to={getProjectIncidentsPath(projectId)}>Incidents</NavLink>
      </li>
      <li>
        <NavLink to={getProjectIntegrationPath(projectId)}>Integration</NavLink>
      </li>
      <li>
        <NavLink to={getProjectSettingsPath(projectId)}>Settings</NavLink>
      </li>
    </List>
  </Nav>
);

export default ProjectTabs;
