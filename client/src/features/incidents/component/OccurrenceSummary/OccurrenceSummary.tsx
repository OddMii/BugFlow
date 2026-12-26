import { Summary } from './OccurrenceSummary.styled';
import { Card, Label, Value } from '../IncidentStats/IncidentStats.styled';
import { formatSeenDate } from '../../utils/formatSeenDate';
import { getOccurrences } from '../../utils/getOccurrences';
import type { Incident } from '../../types/incident.types';

interface Props {
  incident: Incident;
}

const OccurrenceSummary = ({ incident }: Props) => {
  const { count, firstSeenAt, lastSeenAt } = getOccurrences(incident);

  return (
    <Summary aria-label="Occurrences of this incident">
      <Card>
        <Label>Occurrences</Label>
        <Value>{count}</Value>
      </Card>
      <Card>
        <Label>First Seen</Label>
        <Value>{formatSeenDate(firstSeenAt)}</Value>
      </Card>
      <Card>
        <Label>Last Seen</Label>
        <Value>{formatSeenDate(lastSeenAt)}</Value>
      </Card>
    </Summary>
  );
};

export default OccurrenceSummary;
