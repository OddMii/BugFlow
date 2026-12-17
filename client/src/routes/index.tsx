import { Routes, Route } from 'react-router-dom';
import { PATHS } from './paths';
import ProjectsPage from '../pages/ProjectsPage/projectspage';
import ProjectDetailsPage from '../pages/ProjectDetailsPage/projectdetailspage';
import ProjectSettingsPage from '../pages/ProjectSettingsPage/projectsettingspage';

const AppRoutes = () => (
  <Routes>
    <Route path={PATHS.projects} element={<ProjectsPage />} />
    <Route path={PATHS.projectDetails} element={<ProjectDetailsPage />} />
    <Route path={PATHS.projectSettings} element={<ProjectSettingsPage />} />
  </Routes>
);

export default AppRoutes;
