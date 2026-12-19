import { Code, Title, Badges, Badge, Card, Description, Facts, Section, Label, Text, Actions, ActionButton } from './IncidentDetails.styled';
import { SEVERITY_BACKGROUNDS, SEVERITY_COLORS } from '../IncidentList/IncidentList.styled';
import { theme } from '../../../../styles/theme';
import { formatRelativeTime } from '../../../../utils/formatRelativeTime';
import { isValidUrl } from '../../../../utils/isValidUrl';
import type { NumberedIncident } from '../../utils/getProjectIncidents';
import type { Environment } from '../../../../types/environment.types';

interface Props {
  incident: NumberedIncident;
  projectName: string;
  environments: Environment[];
  onEdit: () => void;
  onDelete: () => void;
}

const IncidentDetails = ({ incident, projectName, environments, onEdit, onDelete }: Props) => {
  const { stepsToReproduce, expectedBehavior, actualBehavior, affectedUrl, severity } = incident;
  const environment = environments.find((item) => item.id === incident.environmentId);
  const hasResult = Boolean(expectedBehavior || actualBehavior || affectedUrl);

  return (
    <article aria-labelledby="incident-title">
      <Code>{`${incident.code} · ${projectName}`}</Code>
      <Title id="incident-title">{incident.title}</Title>
      <Badges>
        <Badge $color={SEVERITY_COLORS[severity]} $background={SEVERITY_BACKGROUNDS[severity]}>{`${severity} severity`}</Badge>
        <Badge $color={theme.confirm}>Open</Badge>
        <Badge $color={theme.TextSecondary}>Manual</Badge>
      </Badges>
      <Card aria-labelledby="incident-description">
        <h3 id="incident-description">Description</h3>
        <Description>{incident.description}</Description>
        <Facts>
          <div>
            <dt>Category</dt>
            <dd>{incident.category}</dd>
          </div>
          <div>
            <dt>Environment</dt>
            <dd>{environment?.name ?? 'Unknown / Not specified'}</dd>
          </div>
          <div>
            <dt>Source</dt>
            <dd>Manual report</dd>
          </div>
          <div>
            <dt>Reported</dt>
            <dd>{formatRelativeTime(incident.createdAt)}</dd>
          </div>
        </Facts>
      </Card>
      {(stepsToReproduce || hasResult) && (
        <Card aria-labelledby="incident-reproduction">
          <h3 id="incident-reproduction">Reproduction details</h3>
          {stepsToReproduce && (
            <Section>
              <Label>Steps to reproduce</Label>
              <Text>{stepsToReproduce}</Text>
            </Section>
          )}
          {hasResult && (
            <Section>
              {expectedBehavior && (
                <>
                  <Label>Expected behavior</Label>
                  <Text $color={theme.success}>{expectedBehavior}</Text>
                </>
              )}
              {actualBehavior && (
                <>
                  <Label>Actual behavior</Label>
                  <Text $color={theme.danger}>{actualBehavior}</Text>
                </>
              )}
              {affectedUrl && (
                <>
                  <Label>Affected URL</Label>
                  <Text>
                    {isValidUrl(affectedUrl) ? (
                      <a href={affectedUrl} target="_blank" rel="noreferrer">{affectedUrl}</a>
                    ) : (
                      affectedUrl
                    )}
                  </Text>
                </>
              )}
            </Section>
          )}
        </Card>
      )}
      <Actions>
        <ActionButton type="button" onClick={onEdit}>Edit incident</ActionButton>
        <ActionButton type="button" data-danger="true" onClick={onDelete}>Delete incident</ActionButton>
      </Actions>
    </article>
  );
};

export default IncidentDetails;
