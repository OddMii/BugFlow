import {
  Card, CardTitle, Fields, Field, Label, Value, TechnologyList, WebsiteLink, Stats, StatCard,
} from './ProjectOverview.styled';
import clockIcon from '../../../../images/clock.svg';
import calendarIcon from '../../../../images/calendar.svg';
import externalLinkIcon from '../../../../images/external-link.svg';
import getWebsiteLink from '../../utils/getWebsiteLink';
import formatProjectDate from '../../utils/formatProjectDate';
import { formatRelativeTime } from '../../../../utils/formatRelativeTime';
import type { Project } from '../../../../pages/types/project.types';

interface Props {
  project: Project;
}

const ProjectOverview = ({ project }: Props) => {
  const website = getWebsiteLink(project.websiteUrl);

  return (
    <>
      <Card aria-labelledby="project-information-title">
        <CardTitle id="project-information-title">Project information</CardTitle>
        <Fields>
          <Field>
            <Label>Description</Label>
            <Value>{project.description}</Value>
          </Field>
          <Field>
            <Label>Technologies</Label>
            <Value>
              <TechnologyList>
                {project.technologies.map((technology) => (
                  <li key={technology}>{technology}</li>
                ))}
              </TechnologyList>
            </Value>
          </Field>
          {website && (
            <Field>
              <Label>Website</Label>
              <Value>
                <WebsiteLink href={website.href} target="_blank" rel="noopener noreferrer">
                  {website.label}
                  <img src={externalLinkIcon} alt="" />
                </WebsiteLink>
              </Value>
            </Field>
          )}
        </Fields>
      </Card>
      <Stats>
        <StatCard as="div">
          <img src={clockIcon} alt="" />
          <p>Last updated</p>
          <strong>{formatRelativeTime(project.updatedAt)}</strong>
        </StatCard>
        <StatCard as="div">
          <img src={calendarIcon} alt="" />
          <p>Created at</p>
          <strong>{formatProjectDate(project.createdAt)}</strong>
        </StatCard>
      </Stats>
    </>
  );
};

export default ProjectOverview;
