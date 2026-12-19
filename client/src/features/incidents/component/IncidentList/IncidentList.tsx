import { Link } from 'react-router-dom';
import { List, Item, Main, Code, Name, Meta, Aside, SeverityRow, Severity, Chevron, Time, Count, Empty } from './IncidentList.styled';
import { getIncidentDetailsPath } from '../../../../routes/paths';
import { formatRelativeTime } from '../../../../utils/formatRelativeTime';
import type { NumberedIncident } from '../../utils/getProjectIncidents';

interface Props {
  incidents: NumberedIncident[];
}

const IncidentList = ({ incidents }: Props) => {
  if (incidents.length === 0) return <Empty>No incidents yet.</Empty>;

  return (
    <>
      <List>
        {incidents.map((incident) => {
          const isUpdated = Date.parse(incident.updatedAt) > Date.parse(incident.createdAt);

          return (
            <Item key={incident.id}>
              <Link to={getIncidentDetailsPath(incident.projectId, incident.id)}>
                <Main>
                  <Code>{incident.code}</Code>
                  <Name>{incident.title}</Name>
                  <Meta>{incident.category} · Manual</Meta>
                </Main>
                <Aside>
                  <SeverityRow>
                    <Severity $severity={incident.severity}>{incident.severity}</Severity>
                    <Chevron aria-hidden="true">›</Chevron>
                  </SeverityRow>
                  <Time>
                    {isUpdated ? 'Updated' : 'Created'} {formatRelativeTime(isUpdated ? incident.updatedAt : incident.createdAt)}
                  </Time>
                </Aside>
              </Link>
            </Item>
          );
        })}
      </List>
      <Count>
        Showing {incidents.length} {incidents.length === 1 ? 'incident' : 'incidents'}
      </Count>
    </>
  );
};

export default IncidentList;
