import { Badge, Card, Empty, Facts, Header, Method, StatusCode, Wide } from './ErrorContext.styled';
import { formatEventDate } from '../../utils/formatSeenDate';
import { formatStatusCode, getStatusCodeKind } from '../../utils/formatStatusCode';
import type { IncidentEvent } from '../../types/incident.types';

interface Props {
  event?: IncidentEvent | null;
}

const EventFacts = ({ event }: { event: IncidentEvent }) => {
  const { errorName, service, endpoint, method, statusCode, responseTime, environment, appVersion } = event;

  return (
    <Facts>
      {errorName && (
        <div>
          <dt>Error Name</dt>
          <dd>{errorName}</dd>
        </div>
      )}
      {service && (
        <div>
          <dt>Service</dt>
          <dd>{service}</dd>
        </div>
      )}
      {(endpoint || method) && (
        <Wide>
          <dt>Endpoint</dt>
          <dd>
            {method && <Method>{method}</Method>}
            {endpoint}
          </dd>
        </Wide>
      )}
      {statusCode !== undefined && (
        <div>
          <dt>Status Code</dt>
          <dd>
            <StatusCode $kind={getStatusCodeKind(statusCode)}>{formatStatusCode(statusCode)}</StatusCode>
          </dd>
        </div>
      )}
      {responseTime !== undefined && (
        <div>
          <dt>Response Time</dt>
          <dd>{`${responseTime.toLocaleString('en-US')} ms`}</dd>
        </div>
      )}
      {environment && (
        <div>
          <dt>Environment</dt>
          <dd>{environment}</dd>
        </div>
      )}
      {appVersion && (
        <div>
          <dt>App Version</dt>
          <dd>{appVersion}</dd>
        </div>
      )}
      <div>
        <dt>Occurred At</dt>
        <dd>{formatEventDate(event.timestamp)}</dd>
      </div>
      <div>
        <dt>Received At</dt>
        <dd>{formatEventDate(event.receivedAt)}</dd>
      </div>
    </Facts>
  );
};

const ErrorContext = ({ event }: Props) => (
  <Card aria-labelledby="incident-error-context">
    <Header $divided={Boolean(event)}>
      <h3 id="incident-error-context">
        <span aria-hidden="true">&lt;/&gt;</span>
        Error Context
      </h3>
      {event && <Badge>Latest event</Badge>}
    </Header>
    {event ? (
      <EventFacts event={event} />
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

export default ErrorContext;
