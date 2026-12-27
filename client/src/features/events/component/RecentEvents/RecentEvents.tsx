import { Card, Header, Title, Side, RefreshButton, List, Row, Info, EventMessage, Meta, Received, Empty } from './RecentEvents.styled';
import ExpandableText from '../../../../components/ExpandableText/ExpandableText';
import { theme } from '../../../../styles/theme';
import ConnectionBadge from '../ConnectionBadge/ConnectionBadge';
import RefreshNotice from '../../../../components/RefreshNotice/RefreshNotice';
import RecentEventsSkeleton from '../RecentEventsSkeleton/RecentEventsSkeleton';
import PageStatus from '../../../../components/PageStatus/PageStatus';
import useEventsOverview from '../../hooks/useEventsOverview';
import { formatRelativeTime } from '../../../../utils/formatRelativeTime';

interface Props {
  projectId: string;
}

const RecentEvents = ({ projectId }: Props) => {
  const { events, stats, status, error, isRefreshFailed, reload } = useEventsOverview(projectId);

  if (!stats || status !== 'ready') return <PageStatus isLoading={status === 'loading'} error={error} onRetry={reload} skeleton={<RecentEventsSkeleton />} />;

  return (
    <Card aria-labelledby="recent-events-title">
      <Header>
        <Title id="recent-events-title">Recent Events</Title>
        <Side>
          <RefreshNotice isVisible={isRefreshFailed} />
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
              <Info>
                <EventMessage>
                  <ExpandableText text={event.message} color={theme.TextPrimary} lines={2} />
                </EventMessage>
                {/* Optional fields that are missing are left out. */}
                {(event.environment || event.service) && (
                  <Meta>{[event.environment, event.service].filter(Boolean).join(' · ')}</Meta>
                )}
                <Meta>{formatRelativeTime(event.receivedAt)}</Meta>
              </Info>
              <Received>Received</Received>
            </Row>
          ))}
        </List>
      )}
    </Card>
  );
};

export default RecentEvents;
