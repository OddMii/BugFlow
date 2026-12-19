import { PageContainer, PageHeader, Toolbar, NewProjectButton, Title } from './projectspage.styled';
import ProjectGrid from '../../features/projects/component/ProjectGrid/ProjectGrid';
import projectsData from '../data/projects.json';
import type { Project } from '../types/project.types';
import ProjectForm from '../../features/projects/component/ProjectForm/ProjectForm';
import DeleteProject from '../../features/projects/component/DeleteProject/DeleteProject';
import SuccessDialog from '../../components/SuccessDialog/SuccessDialog';
import type { SuccessAction } from '../../components/SuccessDialog/SuccessDialog';
import ProjectSearch from '../../features/projects/component/ProjectSearch/ProjectSearch';
import ProjectsEmpty from '../../features/projects/component/ProjectsEmpty/ProjectsEmpty';
import filterProjectsByName from '../../features/projects/utils/filterProjectsByName';
import ProjectSortMenu from '../../features/projects/component/ProjectSortMenu/ProjectSortMenu';
import sortProjects from '../../features/projects/utils/sortProjects';
import { DEFAULT_PROJECT_SORT } from '../../features/projects/constants/projectSortOptions';
import type { ProjectSortKey } from '../../features/projects/constants/projectSortOptions';
import useProjects from '../../features/projects/hooks/useProjects';
import useProjectIncidentsCleanup from '../../features/incidents/hooks/useProjectIncidentsCleanup';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getProjectDetailsPath } from '../../routes/paths';

const initialProjects = projectsData as Project[];

const ProjectsPage = () => {
  const { projects, addProject, updateProject, deleteProject } = useProjects(initialProjects);
  const { countProjectIncidents, deleteProjectIncidents } = useProjectIncidentsCleanup();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<ProjectSortKey>(DEFAULT_PROJECT_SORT);
  const visibleProjects = sortProjects(filterProjectsByName(projects, search), sort);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editedProject, setEditedProject] = useState<Project>();
  const [projectToDelete, setProjectToDelete] = useState<Project>();

  const [success, setSuccess] = useState<{ projectName: Project['name']; action: SuccessAction }>();

  const saveProject = (project: Project) => {
    if (editedProject) updateProject(project);
    else addProject(project);
    setSuccess({ projectName: project.name, action: editedProject ? 'edited' : 'created' });
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditedProject(undefined);
  };

  return (
    <PageContainer>
      <PageHeader>
        <Title>Projects</Title>
        <NewProjectButton type="button" onClick={() => setIsFormOpen(true)}>New project +</NewProjectButton>
      </PageHeader>
      <Toolbar>
        <ProjectSearch value={search} onChange={setSearch} />
        <ProjectSortMenu value={sort} onChange={setSort} />
      </Toolbar>
      {visibleProjects.length === 0 && search.trim() ? (
        <ProjectsEmpty onClear={() => {
          setSearch('');
          setSort(DEFAULT_PROJECT_SORT);
        }} />
      ) : (
        <ProjectGrid projects={visibleProjects} onOpen={(id) => navigate(getProjectDetailsPath(id))} onEdit={setEditedProject} onDelete={(id) => setProjectToDelete(projects.find((project) => project.id === id))} />
      )}
      {(isFormOpen || editedProject) && (
        <ProjectForm
          project={editedProject}
          onClose={closeForm}
          existingNames={projects.filter((project) => project.id !== editedProject?.id).map((project) => project.name)}
          onSave={saveProject}
        />
      )}
      {projectToDelete && (
        <DeleteProject
          projectName={projectToDelete.name}
          incidentCount={countProjectIncidents(projectToDelete.id)}
          onCancel={() => setProjectToDelete(undefined)}
          onConfirm={() => {
            deleteProject(projectToDelete.id);
            deleteProjectIncidents(projectToDelete.id);
            setProjectToDelete(undefined);
            setSuccess({ projectName: projectToDelete.name, action: 'deleted' });
          }}
        />
      )}
      {success && (
        <SuccessDialog subject="project"
          name={success.projectName}
          action={success.action}
          onClose={() => setSuccess(undefined)}
        />
      )}
    </PageContainer>
  );
};

export default ProjectsPage;
