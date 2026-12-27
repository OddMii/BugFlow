import { useState } from 'react';
import { Card, Count, Header, List, PageButton, Pagination, Range } from './EventHistory.styled';
import IncidentEventItem from '../IncidentEventItem/IncidentEventItem';
import EventHistorySkeleton from '../EventHistorySkeleton/EventHistorySkeleton';
import EventHistoryEmpty from '../EventHistoryEmpty/EventHistoryEmpty';
import EventHistoryError from '../EventHistoryError/EventHistoryError';
import RefreshNotice from '../../../../components/RefreshNotice/RefreshNotice';
import SelectMenu from '../../../../components/SelectMenu/SelectMenu';
import { EVENT_SORT_OPTIONS, EVENTS_PER_PAGE } from '../../constants/eventHistoryOptions';
import useIncidentEvents from '../../hooks/useIncidentEvents';
import type { Incident, IncidentEvent, IncidentEventSort } from '../../types/incident.types';

interface Props {
  incidentId: Incident['id'];
}

const EventHistory = ({ incidentId }: Props) => {
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<IncidentEventSort>('newest');
  const [expandedEventIds, setExpandedEventIds] = useState<IncidentEvent['id'][]>([]);
  const { data, error, isFetching, isPlaceholderData, isRefetchError, refetch } = useIncidentEvents(incidentId, { page, limit: EVENTS_PER_PAGE, sort });

  const sortText = EVENT_SORT_OPTIONS.find((option) => option.value === sort)?.label ?? '';

  const changeSort = (newSort: IncidentEventSort) => {
    setSort(newSort);
    setPage(1);
  };

  const toggleEvent = (id: IncidentEvent['id']) =>
    setExpandedEventIds((ids) => (ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]));

  const renderEvents = () => {
    if (!data) {
      return error && !isFetching ? <EventHistoryError onRetry={() => void refetch()} /> : <EventHistorySkeleton />;
    }
    const { data: events, pagination } = data;
    if (pagination.total === 0) return <EventHistoryEmpty />;
    const first = (pagination.page - 1) * pagination.limit + 1;

    return (
      <>
        <Range aria-live="polite">{`Showing ${first}–${first + events.length - 1} of ${pagination.total} events`}</Range>
        <List aria-label="Events" aria-busy={isPlaceholderData}>
          {events.map((event) => (
            <IncidentEventItem key={event.id} event={event} isExpanded={expandedEventIds.includes(event.id)} onToggle={() => toggleEvent(event.id)} />
          ))}
        </List>
        <Pagination aria-label="Event pages">
          <PageButton type="button" disabled={page <= 1 || isPlaceholderData} onClick={() => setPage(page - 1)}>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m15 6-6 6 6 6" />
            </svg>
            Previous
          </PageButton>
          <span>{`Page ${pagination.page} of ${pagination.totalPages}`}</span>
          <PageButton type="button" disabled={!pagination.hasNextPage || isPlaceholderData} onClick={() => setPage(page + 1)}>
            Next
            <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m9 6 6 6-6 6" />
            </svg>
          </PageButton>
        </Pagination>
      </>
    );
  };

  return (
    <Card aria-labelledby="incident-event-history">
      <Header>
        <h3 id="incident-event-history">Event History</h3>
        {data && <Count aria-hidden="true">{data.pagination.total}</Count>}
        <RefreshNotice isVisible={isRefetchError} />
        <SelectMenu
          options={EVENT_SORT_OPTIONS}
          value={sort}
          onChange={changeSort}
          menuLabel="Sort events"
          triggerLabel={`Sort events: ${sortText}`}
          triggerText={sortText}
          width="160px"
        />
      </Header>
      {renderEvents()}
    </Card>
  );
};

export default EventHistory;
