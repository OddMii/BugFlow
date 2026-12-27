import { useState } from 'react';
import { List, ResolveArea, Count, Empty } from './IncidentList.styled';
import IncidentListItem from '../IncidentListItem/IncidentListItem';
import IncidentMenu from '../IncidentMenu/IncidentMenu';
import ResolveIncidentForm from '../ResolveIncidentForm/ResolveIncidentForm';
import { getIncidentDetailsPath } from '../../../../routes/paths';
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
          const environment = environments.find((item) => item.id === incident.environmentId);
          const detailsPath = getIncidentDetailsPath(incident.projectId, incident.id);

          return (
            <IncidentListItem key={incident.id} incident={incident} environmentName={environment?.name} detailsPath={detailsPath}>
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
            </IncidentListItem>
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
