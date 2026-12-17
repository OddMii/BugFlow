import type { ReactNode } from 'react';
import { Page } from './ProjectPageLayout.styled';
import ProjectBreadcrumb from '../ProjectBreadcrumb/ProjectBreadcrumb';
import ProjectDetailsHeader from '../ProjectDetailsHeader/ProjectDetailsHeader';
import ProjectTabs from '../ProjectTabs/ProjectTabs';
import type { Project } from '../../../../pages/types/project.types';

interface Props {
  project: Project;
  children: ReactNode;
}

const ProjectPageLayout = ({ project, children }: Props) => (
  <Page>
    <ProjectBreadcrumb projectName={project.name} />
    <ProjectDetailsHeader project={project} />
    <ProjectTabs projectId={project.id} />
    {children}
  </Page>
);

export default ProjectPageLayout;
