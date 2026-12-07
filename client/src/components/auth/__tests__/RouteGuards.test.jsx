import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router';
import { ROLES } from '@shared/constants/roles';
import { ProtectedRoute } from '../ProtectedRoute.jsx';
import { PublicOnlyRoute } from '../PublicOnlyRoute.jsx';
import * as AuthContextModule from '@/context/AuthContext.jsx';

describe('Route Guards', () => {
  it('ProtectedRoute shows skeleton while auth is loading', () => {
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      status: 'loading',
      user: null,
    });

    render(
      <MemoryRouter initialEntries={['/app']}>
        <Routes>
          <Route element={<ProtectedRoute allowedRoles={[ROLES.TRAINEE]} />}>
            <Route path="/app" element={<div>Trainee App</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByTestId('auth-loading-skeleton')).toBeInTheDocument();
    expect(screen.queryByText('Trainee App')).not.toBeInTheDocument();
  });

  it('ProtectedRoute redirects unauthenticated users to /login', () => {
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      status: 'unauthenticated',
      user: null,
    });

    render(
      <MemoryRouter initialEntries={['/app']}>
        <Routes>
          <Route path="/login" element={<div>Login Screen</div>} />
          <Route element={<ProtectedRoute allowedRoles={[ROLES.TRAINEE]} />}>
            <Route path="/app" element={<div>Trainee App</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Login Screen')).toBeInTheDocument();
  });

  it('ProtectedRoute renders 403 Forbidden when role is not allowed', () => {
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      status: 'authenticated',
      user: { id: 'u1', role: ROLES.TRAINEE },
    });

    render(
      <MemoryRouter initialEntries={['/admin/trainers']}>
        <Routes>
          <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]} />}>
            <Route path="/admin/trainers" element={<div>Admin Panel</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('403')).toBeInTheDocument();
    expect(screen.queryByText('Admin Panel')).not.toBeInTheDocument();
  });

  it('PublicOnlyRoute redirects authenticated user to role home route', () => {
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      status: 'authenticated',
      user: { id: 'u1', role: ROLES.ADMIN },
    });

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<div>Login Screen</div>} />
          </Route>
          <Route path="/admin/trainers" element={<div>Admin Panel</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Admin Panel')).toBeInTheDocument();
  });
});
