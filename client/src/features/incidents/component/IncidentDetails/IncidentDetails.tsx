import { useState } from 'react';
import { 
  Title, 
  Badges, 
  Badge, 
  Card, 
  Columns, 
  Section, 
  Label, 
  Text, 
  Actions, 
  ActionButton, 
  ReopenButton 
} from './IncidentDetails.styled';
import StatusBadge from '../StatusBadge/StatusBadge';
import StatusDropdown from '../StatusDropdown/StatusDropdown';
import ActivityHistory from '../ActivityHistory/ActivityHistory';
import ExpandableText from '../../../../components/ExpandableText/ExpandableText';
import GeneralInformation from '../GeneralInformation/GeneralInformation';
import OccurrenceSummary from '../OccurrenceSummary/OccurrenceSummary';
import ReportSummary from '../ReportSummary/ReportSummary';
import ErrorContext from '../ErrorContext/ErrorContext';
import StackTrace from '../StackTrace/StackTrace';
import EventHistory from '../EventHistory/EventHistory';
import ResolutionCard from '../ResolutionCard/ResolutionCard';
import ResolveIncidentForm from '../ResolveIncidentForm/ResolveIncidentForm';
import { canChangeStatus } from '../../utils/statusTransitions';
import { theme } from '../../../../styles/theme';
import { isValidUrl } from '../../../../utils/isValidUrl';
import type { NumberedIncident } from '../../utils/getProjectIncidents';
import type { IncidentDetails as IncidentWithEvent, IncidentStatus } from '../../types/incident.types';
import type { Environment } from '../../../../types/environment.types';

interface Props {
  incident: NumberedIncident & Pick<IncidentWithEvent, 'latestEvent'>;
  environments: Environment[];
  onEdit: () => void;
  onDelete: () => void;
  onResolve: (resolutionNote: string) => void;
  onReopen: () => void;
  onStatusChange: (status: IncidentStatus) => void;
}

const IncidentDetails = ({ incident, environments, onEdit, onDelete, onResolve, onReopen, onStatusChange }: Props) => {
  const [isResolving, setIsResolving] = useState(false);
  const isResolved = incident.status === 'resolved';
  const canResolve = canChangeStatus(incident.status, 'resolved');
  const { stepsToReproduce, expectedBehavior, actualBehavior, affectedUrl, severity } = incident;
  const environment = environments.find((item) => item.id === incident.environmentId);
  const hasResult = Boolean(expectedBehavior || actualBehavior || affectedUrl);

  return (
    <article aria-labelledby="incident-title">
      <Title id="incident-title">{incident.title}</Title>
      <Badges>
        <Badge $color={theme.severity[severity].text} $background={theme.severity[severity].background}>{`${severity} severity`}</Badge>
        {isResolved ? (
          <StatusBadge status={incident.status} />
        ) : (
          <StatusDropdown status={incident.status} onChange={onStatusChange} />
        )}
        <Badge $color={theme.source[incident.source].text} $background={theme.source[incident.source].background}>
          {incident.source === 'automatic' ? 'Automatic' : 'Manual'}
        </Badge>
        {isResolved && <ReopenButton type="button" onClick={onReopen}>Reopen incident</ReopenButton>}
      </Badges>
      {incident.source === 'automatic' ? <OccurrenceSummary incident={incident} /> : <ReportSummary incident={incident} />}
      <Columns>
        <div>
          <Card aria-labelledby="incident-description">
            <h3 id="incident-description">Description</h3>
            <ExpandableText text={incident.description} />
          </Card>
          {incident.source === 'automatic' && (
            <>
              <ErrorContext event={incident.latestEvent} />
              <StackTrace key={incident.latestEvent?.id} stackTrace={incident.latestEvent?.stackTrace} isLatest={Boolean(incident.latestEvent)} />
              <EventHistory key={incident.id} incidentId={incident.id} />
            </>
          )}
          {(stepsToReproduce || hasResult) && (
            <Card aria-labelledby="incident-reproduction">
              <h3 id="incident-reproduction">Reproduction details</h3>
              {stepsToReproduce && (
                <Section>
                  <Label>Steps to reproduce</Label>
                  <ExpandableText text={stepsToReproduce} />
                </Section>
              )}
              {hasResult && (
                <Section>
                  {expectedBehavior && (
                    <>
                      <Label>Expected behavior</Label>
                      <ExpandableText text={expectedBehavior} color={theme.success} />
                    </>
                  )}
                  {actualBehavior && (
                    <>
                      <Label>Actual behavior</Label>
                      <ExpandableText text={actualBehavior} color={theme.danger} />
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
          {isResolved && (
            <ResolutionCard resolutionNote={incident.resolutionNote} resolvedAt={incident.resolvedAt} />
          )}
          <Actions>
            <ActionButton type="button" data-danger="true" onClick={onDelete}>Delete incident</ActionButton>
            {!isResolved && <ActionButton type="button" onClick={onEdit}>Edit incident</ActionButton>}
            {canResolve && (
              <ActionButton type="button" data-success="true" onClick={() => setIsResolving(true)}>Resolve incident</ActionButton>
            )}
          </Actions>
          {canResolve && isResolving && (
            <ResolveIncidentForm
              onCancel={() => setIsResolving(false)}
              onConfirm={(resolutionNote) => {
                setIsResolving(false);
                onResolve(resolutionNote);
              }}
            />
          )}
        </div>
        <div>
          <GeneralInformation category={incident.category} environmentName={environment?.name} createdAt={incident.createdAt} source={incident.source} />
          <ActivityHistory incident={incident} />
        </div>
      </Columns>
    </article>
  );
};

export default IncidentDetails;
