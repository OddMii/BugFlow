import { Grid } from "./ProjectGrid.styled";
import ProjectCard from "../ProjectCard/ProjectCard";
import type { Project } from "../../../../pages/types/project.types";

interface Props {
  projects: Project[];
  onEdit: (project: Project) => void;
  onDelete: (id: Project['id']) => void;
  onOpen: (id: Project['id']) => void;
}

const ProjectGrid = ({ projects, onEdit, onDelete, onOpen }: Props) => {
  return (
    <Grid>
      {projects.map((project) => (
        <ProjectCard key={project.id} project={project} onEdit={onEdit} onDelete={onDelete} onOpen={onOpen} />
      ))}
    </Grid>
  );
};

export default ProjectGrid;