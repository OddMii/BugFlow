import { useState } from 'react';
import { Link } from 'react-router-dom';
import { List, Item, Main, Heading, Code, Name, Meta, Aside, StatusSlot, Severity, Time, ResolveArea, Count, Empty } from './IncidentList.styled';
import StatusBadge from '../StatusBadge/StatusBadge';
import IncidentMenu from '../IncidentMenu/IncidentMenu';
import ResolveIncidentForm from '../ResolveIncidentForm/ResolveIncidentForm';
import { getIncidentDetailsPath } from '../../../../routes/paths';
import { formatRelativeTime } from '../../../../utils/formatRelativeTime';
import { canChangeStatus } from '../../utils/statusTransitions';
import type { NumberedIncident } from '../../utils/getProjectIncidents';
import type { IncidentStatus } from '../../types/incident.types';
import type { Environment } from '../../../../types/environment.types';

interface Props {
  incidents: NumberedIncident[];
  environments: Environment[];
  onEdit: (incident: NumberedIncident) => void;
  onStatusChange: (incident: NumberedIncident, status: IncidentStatus, resolutionNote?: string) => unknown;
  onDelete: (incident: NumberedIncident) => void;
}

const IncidentList = ({ incidents, environments, onEdit, onStatusChange, onDelete }: Props) => {
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  if (incidents.length === 0) return <Empty>No incidents yet.</Empty>;

  return (
    <>
      <List>
        {incidents.map((incident) => {
          const isUpdated = Date.parse(incident.updatedAt) > Date.parse(incident.createdAt);
          const environment = environments.find((item) => item.id === incident.environmentId);
          const detailsPath = getIncidentDetailsPath(incident.projectId, incident.id);

          return (
            <Item key={incident.id}>
              <Link to={detailsPath}>
                <Main>
                  <Heading>
                    <Code>{incident.code}</Code>
                    <Name>{incident.title}</Name>
                  </Heading>
                  <Meta>
                    <Severity $severity={incident.severity}>{incident.severity}</Severity> · {incident.category} ·{' '}
                    {environment?.name ?? 'Unknown environment'} · Manual
                  </Meta>
                </Main>
                <Aside>
                  <StatusSlot>
                    <StatusBadge status={incident.status} />
                  </StatusSlot>
                  <Time>
                    {isUpdated ? 'Updated' : 'Created'} {formatRelativeTime(isUpdated ? incident.updatedAt : incident.createdAt)}
                  </Time>
                </Aside>
              </Link>
              <IncidentMenu
                code={incident.code}
                status={incident.status}
                detailsPath={detailsPath}
                onEdit={() => onEdit(incident)}
                onStatusChange={(status) => onStatusChange(incident, status)}
                onResolve={() => setResolvingId(incident.id)}
                onDelete={() => onDelete(incident)}
              />
              {resolvingId === incident.id && canChangeStatus(incident.status, 'resolved') && (
                <ResolveArea>
                  <ResolveIncidentForm
                    onCancel={() => setResolvingId(null)}
                    onConfirm={(resolutionNote) => {
                      setResolvingId(null);
                      onStatusChange(incident, 'resolved', resolutionNote);
                    }}
                  />
                </ResolveArea>
              )}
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
