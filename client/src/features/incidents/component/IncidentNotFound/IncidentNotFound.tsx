import { Link } from 'react-router-dom';
import { Message } from './IncidentNotFound.styled';
import { getProjectIncidentsPath } from '../../../../routes/paths';

interface Props {
  projectId: string;
}

const IncidentNotFound = ({ projectId }: Props) => (
  <Message>
    Incident not found. <Link to={getProjectIncidentsPath(projectId)}>Back to incidents</Link>
  </Message>
);

export default IncidentNotFound;
