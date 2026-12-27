import { useId } from 'react';
import { Badge, Card, Empty, Header } from './ErrorContext.styled';
import EventFacts from '../EventFacts/EventFacts';
import type { IncidentEvent } from '../../types/incident.types';

interface Props {
  event?: IncidentEvent | null;
  // An event of Event History: it is not the latest one, and its environment is not listed.
  isHistory?: boolean;
}

const ErrorContext = ({ event, isHistory = false }: Props) => {
  const titleId = useId();

  return (
    <Card aria-labelledby={titleId}>
      <Header $divided={Boolean(event)}>
        <h3 id={titleId}>
          Error Context
        </h3>
        {event && !isHistory && <Badge>Latest event</Badge>}
      </Header>
      {event ? (
        <EventFacts event={event} hideEnvironment={isHistory} />
      ) : (
        <Empty>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
            <path d="M9.8 10.5a2.3 2.3 0 0 1 4.4 .8c0 1.5-2.2 1.9-2.2 3.2" />
            <path d="M12 17.5h.01" />
          </svg>
          <strong>Error context unavailable</strong>
          <p>Technical details are not available for this incident.</p>
        </Empty>
      )}
    </Card>
  );
};

export default ErrorContext;
