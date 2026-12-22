import { Card, Facts } from './GeneralInformation.styled';
import { formatRelativeTime } from '../../../../utils/formatRelativeTime';
import type { Incident } from '../../types/incident.types';

interface Props {
  category: Incident['category'];
  environmentName?: string;
  createdAt: Incident['createdAt'];
}

const GeneralInformation = ({ category, environmentName, createdAt }: Props) => (
  <Card aria-labelledby="incident-general">
    <h3 id="incident-general">General information</h3>
    <Facts>
      <div>
        <dt>Category</dt>
        <dd>{category}</dd>
      </div>
      <div>
        <dt>Environment</dt>
        <dd>{environmentName ?? 'Unknown / Not specified'}</dd>
      </div>
      <div>
        <dt>Reported</dt>
        <dd>{formatRelativeTime(createdAt)}</dd>
      </div>
      <div>
        <dt>Source</dt>
        <dd>Manual report</dd>
      </div>
    </Facts>
  </Card>
);

export default GeneralInformation;
