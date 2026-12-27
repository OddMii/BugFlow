import { Chevron, EventButton, EventIcon, EventText } from './EventHeader.styled';
import { StatusCode } from '../EventFacts/EventFacts.styled';
import { formatEventRowDate } from '../../utils/formatSeenDate';
import { getStatusCodeKind } from '../../utils/formatStatusCode';
import type { IncidentEvent } from '../../types/incident.types';

interface Props {
  event: IncidentEvent;
  isExpanded: boolean;
  detailsId: string;
  onToggle: () => void;
}

const EventHeader = ({ event, isExpanded, detailsId, onToggle }: Props) => {
  const request = [event.method, event.endpoint].filter(Boolean).join(' ');

  return (
    <EventButton type="button" aria-expanded={isExpanded} aria-controls={isExpanded ? detailsId : undefined} onClick={onToggle}>
      <EventIcon aria-hidden="true">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7.5v5M12 16h.01" />
        </svg>
      </EventIcon>
      <EventText>
        <strong>{event.message}</strong>
        <span>{[request, formatEventRowDate(event.receivedAt)].filter(Boolean).join(' · ')}</span>
      </EventText>
      {event.statusCode !== undefined && <StatusCode $kind={getStatusCodeKind(event.statusCode)}>{event.statusCode}</StatusCode>}
      <Chevron $up={isExpanded} aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="m6 9 6 6 6-6" />
      </Chevron>
    </EventButton>
  );
};

export default EventHeader;
