import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { LoginPage } from '../LoginPage.jsx';
import * as AuthContextModule from '@/context/AuthContext.jsx';

describe('LoginPage', () => {
  const mockLogin = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      login: mockLogin,
      status: 'unauthenticated',
      user: null,
    });
  });

  it('toggles password visibility and submits valid credentials', async () => {
    const user = userEvent.setup();
    mockLogin.mockResolvedValueOnce({
      user: { id: 'u1', role: 'trainee', status: 'active' },
      accessToken: 'tok',
    });

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    const passwordInput = screen.getByLabelText('Password');
    expect(passwordInput).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: /show password/i }));
    expect(passwordInput).toHaveAttribute('type', 'text');

    await user.type(screen.getByLabelText('Email'), 'learner@example.com');
    await user.type(passwordInput, 'Strong@123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith({
        email: 'learner@example.com',
        password: 'Strong@123',
      });
    });
  });

  it('maps 401 INVALID_CREDENTIALS to a generic error message', async () => {
    const user = userEvent.setup();
    mockLogin.mockRejectedValueOnce({
      response: { status: 401, data: { error: { code: 'INVALID_CREDENTIALS' } } },
    });

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText('Email'), 'learner@example.com');
    await user.type(screen.getByLabelText('Password'), 'Wrong@123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/invalid email or password/i);
  });

  it('transitions to pending approval screen on 403 ACCOUNT_PENDING_APPROVAL', async () => {
    const user = userEvent.setup();
    mockLogin.mockRejectedValueOnce({
      response: { status: 403, data: { error: { code: 'ACCOUNT_PENDING_APPROVAL' } } },
    });

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText('Email'), 'trainer@example.com');
    await user.type(screen.getByLabelText('Password'), 'Strong@123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(
      await screen.findByRole('heading', { name: /awaiting admin approval/i })
    ).toBeInTheDocument();
  });

  it('shows clear message on 403 ACCOUNT_INACTIVE and 429 rate limit', async () => {
    const user = userEvent.setup();
    mockLogin.mockRejectedValueOnce({
      response: { status: 403, data: { error: { code: 'ACCOUNT_INACTIVE' } } },
    });

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText('Email'), 'user@example.com');
    await user.type(screen.getByLabelText('Password'), 'Strong@123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/inactive/i);

    mockLogin.mockRejectedValueOnce({
      response: { status: 429, data: { error: { code: 'TOO_MANY_REQUESTS' } } },
    });
    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/too many/i);
  });

  it('ignores cross-role fromPath on login and redirects to role home, while allowing role-permitted fromPath', async () => {
    const user = userEvent.setup();
    mockLogin.mockResolvedValueOnce({
      user: { id: 'u-trainee', role: 'trainee', status: 'active' },
      accessToken: 'tok-1',
    });

    const { unmount } = render(
      <MemoryRouter
        initialEntries={[{ pathname: '/login', state: { from: { pathname: '/trainer/courses' } } }]}
      >
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/trainee/overview" element={<div>Trainee Overview Landing</div>} />
          <Route path="/trainer/courses" element={<div>Trainer Courses Forbidden</div>} />
        </Routes>
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText('Email'), 'trainee@example.com');
    await user.type(screen.getByLabelText('Password'), 'Strong@123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Trainee Overview Landing')).toBeInTheDocument();
    expect(screen.queryByText('Trainer Courses Forbidden')).not.toBeInTheDocument();
    unmount();

    // Admin redirected from /trainee/support lands on /admin/trainers
    mockLogin.mockResolvedValueOnce({
      user: { id: 'u-admin', role: 'admin', status: 'active' },
      accessToken: 'tok-2',
    });
    const { unmount: unmount2 } = render(
      <MemoryRouter
        initialEntries={[{ pathname: '/login', state: { from: { pathname: '/trainee/support' } } }]}
      >
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/admin/trainers" element={<div>Admin Home Landing</div>} />
          <Route path="/trainee/support" element={<div>Trainee Support Forbidden</div>} />
        </Routes>
      </MemoryRouter>
    );
    await user.type(screen.getByLabelText('Email'), 'admin@example.com');
    await user.type(screen.getByLabelText('Password'), 'Strong@123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText('Admin Home Landing')).toBeInTheDocument();
    unmount2();

    // Role-permitted fromPath (/trainee/support for trainee) is preserved
    mockLogin.mockResolvedValueOnce({
      user: { id: 'u-trainee', role: 'trainee', status: 'active' },
      accessToken: 'tok-3',
    });
    render(
      <MemoryRouter
        initialEntries={[{ pathname: '/login', state: { from: { pathname: '/trainee/support' } } }]}
      >
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/trainee/support" element={<div>Trainee Support Allowed</div>} />
        </Routes>
      </MemoryRouter>
    );
    await user.type(screen.getByLabelText('Email'), 'trainee@example.com');
    await user.type(screen.getByLabelText('Password'), 'Strong@123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText('Trainee Support Allowed')).toBeInTheDocument();
  });
});
