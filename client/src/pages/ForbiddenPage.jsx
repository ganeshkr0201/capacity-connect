import { Link } from 'react-router';
import { ShieldAlert } from 'lucide-react';
import { Button, Logo } from '@/components/ui';
import { useAuth } from '@/context/AuthContext.jsx';
import { ROUTES, getRoleHomeRoute } from '@/config/routes.js';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';

export function ForbiddenPage() {
  useDocumentTitle('Access Denied');
  const { user, status } = useAuth();
  const target = status === 'authenticated' ? getRoleHomeRoute(user?.role) : ROUTES.HOME;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface px-4 py-12 text-center">
      <div className="max-w-md rounded-[12px] border border-slate-200 bg-white p-8 shadow-xs">
        <div className="mb-4 flex justify-center">
          <Logo variant="mark" height={44} />
        </div>
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-900">
          <ShieldAlert className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
        </div>
        <p className="mt-4 text-sm font-semibold text-primary-600">403</p>
        <h1 className="mt-1 text-2xl font-bold text-ink">Access denied</h1>
        <p className="mt-2 text-sm text-ink-secondary">
          You do not have permission to view this workspace.
        </p>
        <div className="mt-6 flex justify-center">
          <Link to={target}>
            <Button variant="primary">Go to your workspace</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
