import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { ROLES } from '@shared/constants/roles';
import { ROUTES } from '@/config/routes.js';
import { NAV_ITEMS_BY_ROLE } from '@/config/navigation.js';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute.jsx';
import { PublicOnlyRoute } from '@/components/auth/PublicOnlyRoute.jsx';

const mockUseAuth = vi.fn();

vi.mock('@/context/AuthContext.jsx', () => ({
  useAuth: () => mockUseAuth(),
}));

function renderRouteMatrix(initialEntry) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path={ROUTES.HOME} element={<div>Home View</div>} />
        <Route path={ROUTES.TRAINER_PUBLIC_PROFILE} element={<div>Public Trainer Profile View</div>} />
        <Route element={<PublicOnlyRoute />}>
          <Route path={ROUTES.LOGIN} element={<div>Login View</div>} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={[ROLES.TRAINEE]} />}>
          <Route path={ROUTES.TRAINEE_DASHBOARD} element={<div>Trainee Workspace View</div>} />
          <Route path={ROUTES.TRAINEE_COURSES} element={<div>Trainee Courses View</div>} />
          <Route path={ROUTES.TRAINEE_OVERVIEW} element={<div>Trainee Overview View</div>} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={[ROLES.TRAINER]} />}>
          <Route path={ROUTES.TRAINER_DASHBOARD} element={<div>Trainer Workspace View</div>} />
          <Route path={ROUTES.TRAINER_COURSES} element={<div>Trainer Studio View</div>} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]} />}>
          <Route path={ROUTES.ADMIN_TRAINERS} element={<div>Admin Trainers View</div>} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={[ROLES.TRAINEE, ROLES.TRAINER, ROLES.ADMIN]} />}>
          <Route path={ROUTES.PROFILE} element={<div>Profile View</div>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

describe('App Route Matrix & Strict Role Isolation', () => {
  beforeEach(() => {
    mockUseAuth.mockReset();
  });

  it('redirects unauthenticated users from protected routes to login', () => {
    mockUseAuth.mockReturnValue({ status: 'unauthenticated', user: null });
    const unauthPublic = renderRouteMatrix('/trainers/t-1');
    expect(screen.getByText('Public Trainer Profile View')).toBeInTheDocument();
    unauthPublic.unmount();

    mockUseAuth.mockReturnValue({ status: 'unauthenticated', user: null });
    renderRouteMatrix(ROUTES.TRAINEE_COURSES);
    expect(screen.getByText('Login View')).toBeInTheDocument();
  });

  it('enforces strict role isolation for trainee, trainer, and admin', () => {
    mockUseAuth.mockReturnValue({
      status: 'authenticated',
      user: { role: ROLES.TRAINEE },
    });
    const { unmount } = renderRouteMatrix(ROUTES.TRAINER_COURSES);
    expect(screen.getByRole('heading', { name: /Access denied/i })).toBeInTheDocument();
    unmount();

    mockUseAuth.mockReturnValue({
      status: 'authenticated',
      user: { role: ROLES.TRAINER },
    });
    const trainerRes = renderRouteMatrix(ROUTES.ADMIN_TRAINERS);
    expect(screen.getByRole('heading', { name: /Access denied/i })).toBeInTheDocument();
    trainerRes.unmount();

    mockUseAuth.mockReturnValue({
      status: 'authenticated',
      user: { role: ROLES.ADMIN },
    });
    renderRouteMatrix(ROUTES.TRAINEE_DASHBOARD);
    expect(screen.getByRole('heading', { name: /Access denied/i })).toBeInTheDocument();
  });

  it('allows each role into its authorized routes', () => {
    mockUseAuth.mockReturnValue({
      status: 'authenticated',
      user: { role: ROLES.ADMIN },
    });
    const adminRes = renderRouteMatrix(ROUTES.ADMIN_TRAINERS);
    expect(screen.getByText('Admin Trainers View')).toBeInTheDocument();
    adminRes.unmount();

    mockUseAuth.mockReturnValue({
      status: 'authenticated',
      user: { role: ROLES.TRAINER },
    });
    const trainerRes = renderRouteMatrix(ROUTES.TRAINER_COURSES);
    expect(screen.getByText('Trainer Studio View')).toBeInTheDocument();
    trainerRes.unmount();

    // Competency framework route & nav items removed across all roles
    expect(ROUTES.MANAGE_COMPETENCIES).toBeUndefined();
    Object.values(NAV_ITEMS_BY_ROLE).forEach((items) => {
      expect(items.some((item) => /competenc/i.test(item.label))).toBe(false);
    });

    mockUseAuth.mockReturnValue({
      status: 'authenticated',
      user: { role: ROLES.TRAINEE },
    });
    expect(ROUTES.TRAINEE_COMPETENCIES).toBeUndefined();
    renderRouteMatrix(ROUTES.TRAINEE_OVERVIEW);
    expect(screen.getByText('Trainee Overview View')).toBeInTheDocument();
  });
});
