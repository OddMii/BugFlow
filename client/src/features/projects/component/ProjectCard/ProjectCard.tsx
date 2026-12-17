import type { MouseEvent } from 'react';
import { Card, TitleRow, Title, Description, UpdatedAt } from './ProjectCard.styled';
import OverlayText from '../OverlayText/OverlayText';
import ProjectTags from '../ProjectTags/ProjectTags';
import ProjectMenu from '../ProjectMenu/ProjectMenu';
import ProjectIcon from '../../constants/ProjectIcon/ProjectIcon';
import type { Project } from "../../../../pages/types/project.types";
import { formatRelativeTime } from '../../../../utils/formatRelativeTime';

interface Props {
  project: Project;
  onEdit: (project: Project) => void;
  onDelete: (id: Project['id']) => void;
  onOpen: (id: Project['id']) => void;
}

const ProjectCard = ({ project, onEdit, onDelete, onOpen }: Props) => {
  const isUpdated =
    new Date(project.updatedAt).getTime() >
    new Date(project.createdAt).getTime();

  const date = isUpdated
    ? project.updatedAt
    : project.createdAt;

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (!event.currentTarget.contains(target) || target.closest('button')) return;
    onOpen(project.id);
  };

  return (
    <Card onClick={handleClick}>
      <TitleRow>
        <ProjectIcon icon={project.icon} />
        <OverlayText as={Title} text={project.name} />
        <ProjectMenu
          projectName={project.name}
          onEdit={() => onEdit(project)}
          onDelete={() => onDelete(project.id)}
        />
      </TitleRow>
      <OverlayText as={Description} text={project.description} />
      <ProjectTags technologies={project.technologies} />
      <UpdatedAt>
        {isUpdated ? 'Updated' : 'Created'} {formatRelativeTime(date)}
      </UpdatedAt>
    </Card>
  );
}

export default ProjectCard;
