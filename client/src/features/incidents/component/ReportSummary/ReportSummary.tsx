import { Summary } from './ReportSummary.styled';
import { Card, Label, Value } from '../IncidentStats/IncidentStats.styled';
import { useMinuteTick } from '../../hooks/useMinuteTick';
import { formatReportedDate, formatSeenAgo } from '../../utils/formatSeenDate';
import type { Incident } from '../../types/incident.types';

interface Props {
  incident: Incident;
}

const ReportSummary = ({ incident }: Props) => {
  useMinuteTick();

  return (
    <Summary aria-label="Report dates of this incident">
      <Card>
        <Label>Reported At</Label>
        <Value>{formatReportedDate(incident.createdAt)}</Value>
      </Card>
      <Card>
        <Label>Last Updated</Label>
        <Value>{formatSeenAgo(incident.updatedAt)}</Value>
      </Card>
    </Summary>
  );
};

export default ReportSummary;
