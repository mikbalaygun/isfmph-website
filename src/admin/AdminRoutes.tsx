import { Routes, Route } from 'react-router-dom';

import { AuthProvider } from './context/AuthContext';
import { AuthGuard } from './components/AuthGuard';
import { AdminLayout } from './components/AdminLayout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import NewsListPage from './pages/NewsListPage';
import NewsFormPage from './pages/NewsFormPage';
import BoardMembersPage from './pages/BoardMembersPage';
import BoardMemberFormPage from './pages/BoardMemberFormPage';
import ProjectsListPage from './pages/ProjectsListPage';
import ProjectFormPage from './pages/ProjectFormPage';
import GuidelinesListPage from './pages/GuidelinesListPage';
import GuidelineFormPage from './pages/GuidelineFormPage';
import MedicineListPage from './pages/MedicineListPage';
import MedicineFormPage from './pages/MedicineFormPage';
import MembershipApplicationsPage from './pages/MembershipApplicationsPage';
import SiteSettingsPage from './pages/SiteSettingsPage';
import LegalPagesPage from './pages/LegalPagesPage';
import UsersPage from './pages/UsersPage';
import RolesPage from './pages/RolesPage';
import AuditLogsPage from './pages/AuditLogsPage';

export function AdminRoutes() {
  return (
    <AuthProvider>
      <Routes>
        {/* Login — outside AuthGuard */}
        <Route path="login" element={<LoginPage />} />

        {/* Protected admin routes — AuthGuard + AdminLayout */}
        <Route element={<AuthGuard />}>
          <Route element={<AdminLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="news" element={<NewsListPage />} />
            <Route path="news/new" element={<NewsFormPage />} />
            <Route path="news/:id/edit" element={<NewsFormPage />} />
            <Route path="board-members" element={<BoardMembersPage />} />
            <Route path="board-members/new" element={<BoardMemberFormPage />} />
            <Route path="board-members/:id/edit" element={<BoardMemberFormPage />} />
            <Route path="projects" element={<ProjectsListPage />} />
            <Route path="projects/new" element={<ProjectFormPage />} />
            <Route path="projects/:id/edit" element={<ProjectFormPage />} />
            <Route path="guidelines" element={<GuidelinesListPage />} />
            <Route path="guidelines/new" element={<GuidelineFormPage />} />
            <Route path="guidelines/:id/edit" element={<GuidelineFormPage />} />
            <Route path="medicine" element={<MedicineListPage />} />
            <Route path="medicine/new" element={<MedicineFormPage />} />
            <Route path="medicine/:id/edit" element={<MedicineFormPage />} />
            <Route path="membership-applications" element={<MembershipApplicationsPage />} />
            <Route path="site-settings" element={<SiteSettingsPage />} />
            <Route path="legal-pages" element={<LegalPagesPage />} />
            <Route path="users" element={<UsersPage />} />
            <Route path="roles" element={<RolesPage />} />
            <Route path="audit-logs" element={<AuditLogsPage />} />
          </Route>
        </Route>
      </Routes>
    </AuthProvider>
  );
}
