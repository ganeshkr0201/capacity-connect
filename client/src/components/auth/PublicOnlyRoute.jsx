import { Navigate, Outlet } from 'react-router';
import { useAuth } from '@/context/AuthContext.jsx';
import { getRoleHomeRoute } from '@/config/routes.js';
import { PageSkeleton } from './PageSkeleton.jsx';

export function PublicOnlyRoute({ children }) {
  const { status, user } = useAuth();

  if (status === 'loading') {
    return <PageSkeleton />;
  }

  if (status === 'authenticated' && user) {
    return <Navigate to={getRoleHomeRoute(user.role)} replace />;
  }

  return children || <Outlet />;
}
