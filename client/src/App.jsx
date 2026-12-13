import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import PublicOnlyRoute from './components/PublicOnlyRoute.jsx';
import AdminRoute from './components/AdminRoute.jsx';
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import MyIssuesPage from './pages/MyIssuesPage.jsx';
import ReportIssuePage from './pages/ReportIssuePage.jsx';
import IssueDetailsPage from './pages/IssueDetailsPage.jsx';
import AdminDashboardPage from './pages/AdminDashboardPage.jsx';
import AdminIssuesPage from './pages/AdminIssuesPage.jsx';
import AdminIssueDetailsPage from './pages/AdminIssueDetailsPage.jsx';

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />

      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/issues" element={<MyIssuesPage />} />
        <Route path="/issues/new" element={<ReportIssuePage />} />
        <Route path="/issues/:id" element={<IssueDetailsPage />} />
      </Route>

      <Route element={<AdminRoute />}>
        <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
        <Route path="/admin/issues" element={<AdminIssuesPage />} />
        <Route path="/admin/issues/:id" element={<AdminIssueDetailsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
