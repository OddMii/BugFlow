import { Facts, Method, StatusCode, Wide } from './EventFacts.styled';
import { formatEventDate } from '../../utils/formatSeenDate';
import { formatStatusCode, getStatusCodeKind } from '../../utils/formatStatusCode';
import type { IncidentEvent } from '../../types/incident.types';

interface Props {
  event: IncidentEvent;
  hideEnvironment?: boolean;
}

const EventFacts = ({ event, hideEnvironment }: Props) => {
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
      {environment && !hideEnvironment && (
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

export default EventFacts;
