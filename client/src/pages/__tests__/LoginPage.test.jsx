import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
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
});
