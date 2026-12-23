import { Badge } from './ConnectionBadge.styled';
import { CONNECTION_LABELS } from '../../utils/connectionLabels';
import type { ConnectionStatus } from '../../types/event.types';

interface Props {
  status: ConnectionStatus;
}

const ConnectionBadge = ({ status }: Props) => <Badge $status={status}>{CONNECTION_LABELS[status]}</Badge>;

export default ConnectionBadge;
