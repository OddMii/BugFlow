import { Badge } from './StatusBadge.styled';
import type { IncidentStatus } from '../../types/incident.types';

interface Props {
  status: IncidentStatus;
}

const StatusBadge = ({ status }: Props) => <Badge $status={status}>{status}</Badge>;

export default StatusBadge;
