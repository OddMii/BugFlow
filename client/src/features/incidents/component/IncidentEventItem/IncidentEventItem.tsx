import { useId } from 'react';
import EventHeader from '../EventHeader/EventHeader';
import EventDetails from '../EventDetails/EventDetails';
import ErrorContext from '../ErrorContext/ErrorContext';
import StackTrace from '../StackTrace/StackTrace';
import type { IncidentEvent } from '../../types/incident.types';

interface Props {
  event: IncidentEvent;
  isExpanded: boolean;
  onToggle: () => void;
}

const IncidentEventItem = ({ event, isExpanded, onToggle }: Props) => {
  const detailsId = useId();

  return (
    <li>
      <EventHeader event={event} isExpanded={isExpanded} detailsId={detailsId} onToggle={onToggle} />
      {isExpanded && (
        <EventDetails id={detailsId} eventId={event.id}>
          <ErrorContext event={event} isHistory />
          {event.stackTrace?.trim() && <StackTrace stackTrace={event.stackTrace} />}
        </EventDetails>
      )}
    </li>
  );
};

export default IncidentEventItem;
