import { Header, IconTile, Name } from './ProjectDetailsHeader.styled';
import ProjectIcon from '../../constants/ProjectIcon/ProjectIcon';
import type { Project } from '../../../../pages/types/project.types';

interface Props {
  project: Project;
}

const ProjectDetailsHeader = ({ project }: Props) => (
  <Header>
    <IconTile>
      <ProjectIcon icon={project.icon} />
    </IconTile>
    <Name>{project.name}</Name>
  </Header>
);

export default ProjectDetailsHeader;
