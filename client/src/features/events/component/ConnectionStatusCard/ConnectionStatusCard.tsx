import { Card, Header, Title, Stats, Label, Value, Hint } from './ConnectionStatusCard.styled';
import ConnectionBadge from '../ConnectionBadge/ConnectionBadge';
import RefreshNotice from '../../../../components/RefreshNotice/RefreshNotice';
import ConnectionStatusSkeleton from '../ConnectionStatusSkeleton/ConnectionStatusSkeleton';
import PageStatus from '../../../../components/PageStatus/PageStatus';
import useEventStats from '../../hooks/useEventStats';
import { formatRelativeTime } from '../../../../utils/formatRelativeTime';

interface Props {
  projectId: string;
}

const ConnectionStatusCard = ({ projectId }: Props) => {
  const { data: stats, status, error, isRefreshFailed, reload } = useEventStats(projectId);

  if (!stats) return <PageStatus isLoading={status === 'loading'} error={error} onRetry={reload} skeleton={<ConnectionStatusSkeleton />} />;

  return (
    <Card aria-labelledby="connection-status-title">
      <Header>
        <Title id="connection-status-title">Connection Status</Title>
        <RefreshNotice isVisible={isRefreshFailed} />
        <ConnectionBadge status={stats.connectionStatus} />
      </Header>
      <Stats>
        <div>
          <Label>Active API Keys</Label>
          <Value>{stats.activeApiKeys}</Value>
        </div>
        <div>
          <Label>Events Received</Label>
          <Value>{stats.totalEvents}</Value>
        </div>
        <div>
          <Label>Last Event</Label>
          <Value>{stats.lastEventReceivedAt ? formatRelativeTime(stats.lastEventReceivedAt) : 'No events yet'}</Value>
        </div>
      </Stats>
      {stats.connectionStatus === 'connected' && (
        <Hint>Connected means an event came through a key that is still active. Your app may not be running right now.</Hint>
      )}
    </Card>
  );
};

export default ConnectionStatusCard;
