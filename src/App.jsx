import { Navigate, Route, Routes } from 'react-router-dom';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import ProtectedRoute from './routes/ProtectedRoute';
import AppLayout from './components/AppLayout';
import { getDashboardPath, useAuth } from './context/AuthContext';
import SubmitComplaintPage from './pages/SubmitComplaintPage';
import MyComplaintsPage from './pages/MyComplaintsPage';
import ComplaintDetailsPage from './pages/ComplaintDetailsPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import { AdminComplaintsPage, AdminUsersPage, DepartmentsPage } from './pages/AdminPages';
import { AssignedComplaintsPage, StaffDashboardPage } from './pages/StaffPages';
import CommunityComplaintsPage, { CommunityComplaintDetailsPage } from './pages/CommunityComplaintsPage';
import CommunityModerationPage from './pages/CommunityModerationPage';

const roleRoute = (roles, element) => (
  <ProtectedRoute allowedRoles={roles}>
    <AppLayout>{element}</AppLayout>
  </ProtectedRoute>
);

export default function App() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to={getDashboardPath(user.role)} replace /> : <HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/dashboard" element={<Navigate to={user ? getDashboardPath(user.role) : '/login'} replace />} />
      <Route path="/community" element={roleRoute(['USER', 'ADMIN', 'STAFF'], <CommunityComplaintsPage />)} />
      <Route path="/community/complaints/:id" element={roleRoute(['USER', 'ADMIN', 'STAFF'], <CommunityComplaintDetailsPage />)} />
      <Route path="/user" element={roleRoute(['USER'], <DashboardPage />)} />
      <Route path="/submit" element={roleRoute(['USER'], <SubmitComplaintPage />)} />
      <Route path="/my-complaints" element={roleRoute(['USER'], <MyComplaintsPage />)} />
      <Route path="/complaints/:id" element={roleRoute(['USER'], <ComplaintDetailsPage role="USER" />)} />
      <Route path="/admin" element={roleRoute(['ADMIN'], <AdminDashboardPage />)} />
      <Route path="/admin/complaints" element={roleRoute(['ADMIN'], <AdminComplaintsPage />)} />
      <Route path="/admin/complaints/:id" element={roleRoute(['ADMIN'], <ComplaintDetailsPage role="ADMIN" />)} />
      <Route path="/admin/users" element={roleRoute(['ADMIN'], <AdminUsersPage />)} />
      <Route path="/admin/departments" element={roleRoute(['ADMIN'], <DepartmentsPage />)} />
      <Route path="/admin/community-moderation" element={roleRoute(['ADMIN'], <CommunityModerationPage />)} />
      <Route path="/staff" element={roleRoute(['STAFF'], <StaffDashboardPage />)} />
      <Route path="/staff/complaints" element={roleRoute(['STAFF'], <AssignedComplaintsPage />)} />
      <Route path="/staff/complaints/:id" element={roleRoute(['STAFF'], <ComplaintDetailsPage role="STAFF" />)} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
