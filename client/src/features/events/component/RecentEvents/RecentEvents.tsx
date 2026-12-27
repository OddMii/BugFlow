import { Card, Header, Title, Side, Hint, List, Row, Icon, Info, EventMessage, Meta, IncidentLink, Received, Empty } from './RecentEvents.styled';
import ExpandableText from '../../../../components/ExpandableText/ExpandableText';
import { theme } from '../../../../styles/theme';
import RefreshNotice from '../../../../components/RefreshNotice/RefreshNotice';
import RecentEventsSkeleton from '../RecentEventsSkeleton/RecentEventsSkeleton';
import PageStatus from '../../../../components/PageStatus/PageStatus';
import useRecentEvents from '../../hooks/useRecentEvents';
import { RECENT_EVENTS_LIMIT } from '../../constants/recentEventsLimit';
import { getIncidentDetailsPath } from '../../../../routes/paths';
import { formatIncidentCode } from '../../../../utils/formatIncidentCode';
import { formatEventDetails } from '../../utils/formatEventDetails';

interface Props {
  projectId: string;
}

const RecentEvents = ({ projectId }: Props) => {
  const { data: events, status, error, isRefreshFailed, reload } = useRecentEvents(projectId);

  if (!events) return <PageStatus isLoading={status === 'loading'} error={error} onRetry={reload} skeleton={<RecentEventsSkeleton />} />;

  return (
    <Card aria-labelledby="recent-events-title">
      <Header>
        <Title id="recent-events-title">Recent Events</Title>
        <Side>
          <RefreshNotice isVisible={isRefreshFailed} />
          <Hint>{`Last ${RECENT_EVENTS_LIMIT} events`}</Hint>
        </Side>
      </Header>
      {events.length === 0 ? (
        <Empty>No events yet. Send your first event and it will appear here.</Empty>
      ) : (
        <List>
          {events.map((event) => (
            <Row key={event.id}>
              <Icon aria-hidden="true" viewBox="0 0 24 24" width="16" height="16">
                <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M8 12l3 3 5-6" />
              </Icon>
              <Info>
                <EventMessage>
                  <ExpandableText text={event.message} color={theme.TextPrimary} lines={2} />
                </EventMessage>
                <Meta>{formatEventDetails(event)}</Meta>
                {event.incidentId && event.incidentNumber ? (
                  <IncidentLink to={getIncidentDetailsPath(projectId, event.incidentId)}>
                    <span aria-hidden="true">↗</span>
                    <span>{formatIncidentCode(event.incidentNumber)}</span>
                  </IncidentLink>
                ) : (
                  <Meta>Not linked</Meta>
                )}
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
