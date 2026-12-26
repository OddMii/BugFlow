import { Detail, Summary } from './OccurrenceSummary.styled';
import { Card, Label, Value } from '../IncidentStats/IncidentStats.styled';
import { useMinuteTick } from '../../hooks/useMinuteTick';
import { formatSeenAgo, formatSeenDay, formatSeenTime } from '../../utils/formatSeenDate';
import { getOccurrences } from '../../utils/getOccurrences';
import type { Incident } from '../../types/incident.types';

interface Props {
  incident: Incident;
}

const OccurrenceSummary = ({ incident }: Props) => {
  useMinuteTick();
  const { count, firstSeenAt, lastSeenAt } = getOccurrences(incident);

  return (
    <Summary aria-label="Occurrences of this incident">
      <Card>
        <Label>Occurrences</Label>
        <Value>{count}</Value>
        <Detail>Total occurrences</Detail>
      </Card>
      <Card>
        <Label>First Seen</Label>
        <Value>{formatSeenTime(firstSeenAt)}</Value>
        <Detail>{formatSeenDay(firstSeenAt)}</Detail>
      </Card>
      <Card>
        <Label>Last Seen</Label>
        <Value>{formatSeenAgo(lastSeenAt)}</Value>
        <Detail>{formatSeenDay(lastSeenAt)}</Detail>
      </Card>
    </Summary>
  );
};

export default OccurrenceSummary;
