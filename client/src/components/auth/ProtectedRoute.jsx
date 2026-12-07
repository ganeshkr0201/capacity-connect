import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '@/context/AuthContext.jsx';
import { ROUTES } from '@/config/routes.js';
import { PageSkeleton } from './PageSkeleton.jsx';
import { ForbiddenPage } from '@/pages/ForbiddenPage.jsx';

export function ProtectedRoute({ allowedRoles, children }) {
  const { status, user } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return <PageSkeleton />;
  }

  if (status !== 'authenticated' || !user) {
    return <Navigate to={ROUTES.LOGIN} state={{ from: location }} replace />;
  }

  if (Array.isArray(allowedRoles) && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <ForbiddenPage />;
  }

  return children || <Outlet />;
}
