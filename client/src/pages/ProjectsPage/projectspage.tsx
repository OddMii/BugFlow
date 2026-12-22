import { PageContainer, PageHeader, Toolbar, NewProjectButton, Title } from './projectspage.styled';
import ProjectGrid from '../../features/projects/component/ProjectGrid/ProjectGrid';
import type { Project, ProjectDraft } from '../types/project.types';
import ProjectForm from '../../features/projects/component/ProjectForm/ProjectForm';
import DeleteProject from '../../features/projects/component/DeleteProject/DeleteProject';
import SuccessDialog from '../../components/SuccessDialog/SuccessDialog';
import type { SuccessAction } from '../../components/SuccessDialog/SuccessDialog';
import ErrorDialog from '../../components/ErrorDialog/ErrorDialog';
import PageStatus from '../../components/PageStatus/PageStatus';
import ProjectGridSkeleton from '../../features/projects/component/ProjectGridSkeleton/ProjectGridSkeleton';
import ProjectSearch from '../../features/projects/component/ProjectSearch/ProjectSearch';
import ProjectsEmpty from '../../features/projects/component/ProjectsEmpty/ProjectsEmpty';
import filterProjectsByName from '../../features/projects/utils/filterProjectsByName';
import ProjectSortMenu from '../../features/projects/component/ProjectSortMenu/ProjectSortMenu';
import sortProjects from '../../features/projects/utils/sortProjects';
import { DEFAULT_PROJECT_SORT } from '../../features/projects/constants/projectSortOptions';
import type { ProjectSortKey } from '../../features/projects/constants/projectSortOptions';
import useProjects from '../../features/projects/hooks/useProjects';
import useProjectIncidentCount from '../../features/incidents/hooks/useProjectIncidentCount';
import useApiError from '../../hooks/useApiError';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getProjectDetailsPath } from '../../routes/paths';

const ProjectsPage = () => {
  const { projects, status, error: loadError, reload, addProject, updateProject, deleteProject } = useProjects();
  const { countProjectIncidents } = useProjectIncidentCount();
  const { error, attempt, clearError } = useApiError();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<ProjectSortKey>(DEFAULT_PROJECT_SORT);
  const visibleProjects = sortProjects(filterProjectsByName(projects, search), sort);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editedProject, setEditedProject] = useState<Project>();
  const [projectToDelete, setProjectToDelete] = useState<{ project: Project; incidentCount: number }>();

  const [success, setSuccess] = useState<{ projectName: Project['name']; action: SuccessAction }>();

  // Resolves to true when the server saved the project, so the form knows it can close.
  const saveProject = async (draft: ProjectDraft) => {
    const saved = await attempt(() => (editedProject ? updateProject({ ...editedProject, ...draft }) : addProject(draft)));
    if (!saved) return false;
    setSuccess({ projectName: saved.name, action: editedProject ? 'edited' : 'created' });
    return true;
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditedProject(undefined);
  };

  // The dialog says how many incidents go with the project, so it opens once the count is known.
  const askToDelete = async (id: Project['id']) => {
    const project = projects.find((item) => item.id === id);
    if (!project) return;
    const incidentCount = await attempt(() => countProjectIncidents(id));
    if (incidentCount !== undefined) setProjectToDelete({ project, incidentCount });
  };

  const confirmDelete = async (project: Project) => {
    const isDeleted = await attempt(async () => {
      await deleteProject(project.id);
      return true;
    });
    setProjectToDelete(undefined);
    if (isDeleted) setSuccess({ projectName: project.name, action: 'deleted' });
  };

  return (
    <PageContainer>
      <PageHeader>
        <Title>Projects</Title>
        <NewProjectButton type="button" onClick={() => setIsFormOpen(true)}>New project +</NewProjectButton>
      </PageHeader>
      {status !== 'ready' ? (
        <PageStatus isLoading={status === 'loading'} error={loadError} onRetry={reload} skeleton={<ProjectGridSkeleton />} />
      ) : (
        <>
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
            <ProjectGrid projects={visibleProjects} onOpen={(id) => navigate(getProjectDetailsPath(id))} onEdit={setEditedProject} onDelete={askToDelete} />
          )}
        </>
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
          projectName={projectToDelete.project.name}
          incidentCount={projectToDelete.incidentCount}
          onCancel={() => setProjectToDelete(undefined)}
          onConfirm={() => confirmDelete(projectToDelete.project)}
        />
      )}
      {success && (
        <SuccessDialog subject="project"
          name={success.projectName}
          action={success.action}
          onClose={() => setSuccess(undefined)}
        />
      )}
      {error && <ErrorDialog message={error} onClose={clearError} />}
    </PageContainer>
  );
};

export default ProjectsPage;
