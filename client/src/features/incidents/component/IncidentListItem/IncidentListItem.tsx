import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Item, Row, TopRow, Code, SourceTag, Status, Name, Meta, Severity, Occurrences, Time } from './IncidentListItem.styled';
import { formatRelativeTime } from '../../../../utils/formatRelativeTime';
import { getOccurrences } from '../../utils/getOccurrences';
import type { NumberedIncident } from '../../utils/getProjectIncidents';

interface Props {
  incident: NumberedIncident;
  environmentName?: string;
  detailsPath: string;
  // The menu and the resolve card: they sit next to the link, not inside it.
  children?: ReactNode;
}

const IncidentListItem = ({ incident, environmentName, detailsPath, children }: Props) => {
  const isAutomatic = incident.source === 'automatic';
  const { count, lastSeenAt } = getOccurrences(incident);
  const isUpdated = Date.parse(incident.updatedAt) > Date.parse(incident.createdAt);

  return (
    <Item>
      <Link to={detailsPath}>
        <TopRow>
          <Code>{incident.code}</Code>
          <SourceTag $source={incident.source}>{isAutomatic ? 'Automatic' : 'Manual'}</SourceTag>
          <Status $status={incident.status}>{incident.status}</Status>
        </TopRow>
        <Name>{incident.title}</Name>
        <Meta>
          {environmentName ?? 'Unknown environment'} · {incident.category}
        </Meta>
        <Row>
          <Severity $severity={incident.severity}>{incident.severity}</Severity>
          {isAutomatic && (
            <Occurrences>
              {count} {count === 1 ? 'occurrence' : 'occurrences'}
            </Occurrences>
          )}
          <Time>
            {isAutomatic
              ? `Last seen ${formatRelativeTime(lastSeenAt)}`
              : `${isUpdated ? 'Updated' : 'Created'} ${formatRelativeTime(isUpdated ? incident.updatedAt : incident.createdAt)}`}
          </Time>
        </Row>
      </Link>
      {children}
    </Item>
  );
};

export default IncidentListItem;
