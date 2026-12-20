import { Stats, Card, Label, Value } from './IncidentStats.styled';
import countIncidentsByStatus from '../../utils/countIncidentsByStatus';
import type { Incident } from '../../types/incident.types';

interface Props {
  incidents: Incident[];
}

const IncidentStats = ({ incidents }: Props) => {
  const counts = countIncidentsByStatus(incidents);

  return (
    <Stats aria-label="Incidents by status">
      <Card>
        <Label>Total</Label>
        <Value>{incidents.length}</Value>
      </Card>
      <Card>
        <Label>Open</Label>
        <Value $status="open">{counts.open}</Value>
      </Card>
      <Card>
        <Label>Investigating</Label>
        <Value $status="investigating">{counts.investigating}</Value>
      </Card>
      <Card>
        <Label>Resolved</Label>
        <Value $status="resolved">{counts.resolved}</Value>
      </Card>
    </Stats>
  );
};

export default IncidentStats;
