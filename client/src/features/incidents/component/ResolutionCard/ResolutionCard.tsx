import { Card, Note, ResolvedOn } from './ResolutionCard.styled';
import { formatResolvedDate } from '../../utils/formatResolvedDate';

interface Props {
  resolutionNote?: string;
  resolvedAt?: string;
}

const ResolutionCard = ({ resolutionNote, resolvedAt }: Props) => {
  const resolvedDate = resolvedAt ? formatResolvedDate(resolvedAt) : undefined;

  return (
    <Card aria-labelledby="incident-resolution">
      <h3 id="incident-resolution">Resolution</h3>
      {resolutionNote && (
        <Note>
          <h4>Resolution note</h4>
          <p>{resolutionNote}</p>
        </Note>
      )}
      {resolvedDate && <ResolvedOn>{`Resolved on ${resolvedDate}`}</ResolvedOn>}
    </Card>
  );
};

export default ResolutionCard;
