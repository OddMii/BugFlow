import { Card, Header, Title, Side, RefreshButton, List, Row, Received, Empty } from './RecentEvents.styled';
import ConnectionBadge from '../ConnectionBadge/ConnectionBadge';
import PageStatus from '../../../../components/PageStatus/PageStatus';
import useEventsOverview from '../../hooks/useEventsOverview';
import { formatRelativeTime } from '../../../../utils/formatRelativeTime';

interface Props {
  projectId: string;
}

const RecentEvents = ({ projectId }: Props) => {
  const { events, stats, status, error, reload } = useEventsOverview(projectId);

  if (!stats || status !== 'ready') return <PageStatus isLoading={status === 'loading'} error={error} onRetry={reload} />;

  return (
    <Card aria-labelledby="recent-events-title">
      <Header>
        <Title id="recent-events-title">Recent Events</Title>
        <Side>
          <ConnectionBadge status={stats.connectionStatus} />
          <RefreshButton type="button" onClick={reload}>Refresh</RefreshButton>
        </Side>
      </Header>
      {events.length === 0 ? (
        <Empty>No events yet. Send your first event and it will appear here.</Empty>
      ) : (
        <List>
          {events.map((event) => (
            <Row key={event.id}>
              <div>
                <strong>{event.message}</strong>
                <br />
                <span>{event.environment ? `${event.environment} · ` : ''}{formatRelativeTime(event.receivedAt)}</span>
              </div>
              <Received>Received</Received>
            </Row>
          ))}
        </List>
      )}
    </Card>
  );
};

export default RecentEvents;
