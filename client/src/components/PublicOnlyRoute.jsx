import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import LoadingScreen from './LoadingScreen.jsx';

export default function PublicOnlyRoute() {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  if (isAuthenticated) {
    const destination = user?.role === 'admin' ? '/admin/dashboard' : '/dashboard';
    return <Navigate to={destination} replace />;
  }

  return <Outlet />;
}
