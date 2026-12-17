import { Link } from 'react-router-dom';
import { Message } from './ProjectNotFound.styled';
import { PATHS } from '../../../../routes/paths';

const ProjectNotFound = () => (
  <Message>
    Project not found. <Link to={PATHS.projects}>Back to projects</Link>
  </Message>
);

export default ProjectNotFound;
