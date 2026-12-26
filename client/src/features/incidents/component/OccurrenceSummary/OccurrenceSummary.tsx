import { Summary, Note } from './OccurrenceSummary.styled';
import { Card, Label, Value } from '../IncidentStats/IncidentStats.styled';
import { formatSeenDay, formatSeenTime } from '../../utils/formatSeenDate';
import { getOccurrences } from '../../utils/getOccurrences';
import { formatRelativeTime } from '../../../../utils/formatRelativeTime';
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
        <Value>{formatSeenDay(firstSeenAt)}</Value>
        <Note>{formatSeenTime(firstSeenAt)}</Note>
      </Card>
      <Card>
        <Label>Last Seen</Label>
        <Value>{formatRelativeTime(lastSeenAt)}</Value>
        <Note>{formatSeenDay(lastSeenAt)}</Note>
      </Card>
    </Summary>
  );
};

export default OccurrenceSummary;
