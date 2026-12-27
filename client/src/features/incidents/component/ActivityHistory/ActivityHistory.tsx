import { useState } from 'react';
import { Card, Header, List, Item, Icon, EventHeader, Actor, Transition, Note, Footer, Toggle } from './ActivityHistory.styled';
import ActivityIcon from './ActivityIcon';
import ExpandableText from '../../../../components/ExpandableText/ExpandableText';
import { getActivityEvents } from '../../utils/getActivityEvents';
import type { ActivityActor, ActivityKind } from '../../utils/getActivityEvents';
import { formatActivityDate } from '../../utils/formatActivityDate';
import type { Incident, IncidentStatus } from '../../types/incident.types';

const VISIBLE_EVENTS = 3;

const TITLES: Record<ActivityKind, string> = {
  created: 'Incident created',
  investigating: 'Investigation started',
  resolved: 'Incident resolved',
  reopened: 'Incident reopened',
  opened: 'Moved back to open',
};

const STATUS_NAMES: Record<IncidentStatus, string> = {
  open: 'Open',
  investigating: 'Investigating',
  resolved: 'Resolved',
};

const ACTOR_NAMES: Record<ActivityActor, string> = {
  user: 'User',
  system: 'System',
};

interface Props {
  incident: Incident;
}

const ActivityHistory = ({ incident }: Props) => {
  const [showsAll, setShowsAll] = useState(false);
  const events = getActivityEvents(incident);
  const visibleEvents = showsAll ? events : events.slice(0, VISIBLE_EVENTS);

  return (
    <Card aria-labelledby="incident-activity">
      <Header>
        <h3 id="incident-activity">Activity History</h3>
        <span>{events.length === 1 ? '1 event' : `${events.length} events`}</span>
      </Header>
      <List id="incident-activity-list">
        {visibleEvents.map(({ id, kind, actor, at, previousStatus, newStatus, note }) => (
          <Item key={id}>
            <Icon $kind={kind}>
              <ActivityIcon kind={kind} actor={actor} />
            </Icon>
            <EventHeader>
              <h4>{TITLES[kind]}</h4>
              <time dateTime={at}>{formatActivityDate(at)}</time>
            </EventHeader>
            <Actor $actor={actor}>{`By ${ACTOR_NAMES[actor]}`}</Actor>
            {previousStatus && newStatus && (
              <Transition>{`${STATUS_NAMES[previousStatus]} → ${STATUS_NAMES[newStatus]}`}</Transition>
            )}
            {note && (
              <Note>
                <ExpandableText text={note} lines={2} />
              </Note>
            )}
          </Item>
        ))}
      </List>
      {events.length > VISIBLE_EVENTS && (
        <Footer>
          <p>{`Showing ${visibleEvents.length} of ${events.length} events`}</p>
          <Toggle type="button" aria-expanded={showsAll} aria-controls="incident-activity-list" onClick={() => setShowsAll(!showsAll)}>
            {showsAll ? 'Show less' : 'Show more'}
            <span aria-hidden="true">{showsAll ? ' ▴' : ' ▾'}</span>
          </Toggle>
        </Footer>
      )}
    </Card>
  );
};

export default ActivityHistory;
