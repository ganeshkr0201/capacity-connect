import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router';
import { RegisterPage } from '../RegisterPage.jsx';
import { apiClient } from '@/lib/api-client.js';
import * as AuthContextModule from '@/context/AuthContext.jsx';

vi.mock('@/lib/api-client.js', () => ({
  apiClient: {
    post: vi.fn(),
  },
}));

describe('RegisterPage (OTP Flow)', () => {
  const mockRegister = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      register: mockRegister,
      status: 'unauthenticated',
      user: null,
    });
  });

  it('only offers Trainee and Trainer roles (never Admin)', () => {
    render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('radio', { name: 'Trainee' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Trainer' })).toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: /admin/i })).not.toBeInTheDocument();
  });

  it('requests OTP, verifies 6-digit code, registers trainee, and redirects to /app', async () => {
    const user = userEvent.setup();
    apiClient.post.mockResolvedValueOnce({ data: { success: true } });
    mockRegister.mockResolvedValueOnce({
      user: { id: 'u1', role: 'trainee', status: 'active' },
      accessToken: 'tok',
    });

    render(
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/app" element={<div>Trainee Dashboard</div>} />
          <Route path="/trainee/overview" element={<div>Trainee Dashboard</div>} />
        </Routes>
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText('First name'), 'Asha');
    await user.type(screen.getByLabelText('Last name'), 'Rao');
    await user.type(screen.getByLabelText('Email'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'Strong@123');
    await user.click(screen.getByRole('button', { name: /continue/i }));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith('/auth/register/request-otp', {
        email: 'asha@example.com',
      });
    });

    const otpInput = await screen.findByLabelText(/verification code/i);
    await user.type(otpInput, '123456');
    await user.click(screen.getByRole('button', { name: /verify & create account/i }));

    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith({
        firstName: 'Asha',
        lastName: 'Rao',
        email: 'asha@example.com',
        password: 'Strong@123',
        role: 'trainee',
        otp: '123456',
      });
    });

    expect(await screen.findByText('Trainee Dashboard')).toBeInTheDocument();
  });

  it('shows Awaiting admin approval screen when a trainer completes OTP registration', async () => {
    const user = userEvent.setup();
    apiClient.post.mockResolvedValueOnce({ data: { success: true } });
    mockRegister.mockResolvedValueOnce({
      user: { id: 'u2', role: 'trainer', status: 'pending' },
      message: 'Pending approval',
    });

    render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    );

    await user.click(screen.getByRole('radio', { name: 'Trainer' }));
    await user.type(screen.getByLabelText('First name'), 'Vikram');
    await user.type(screen.getByLabelText('Last name'), 'Sen');
    await user.type(screen.getByLabelText('Email'), 'vikram@example.com');
    await user.type(screen.getByLabelText('Password'), 'Strong@123');
    await user.click(screen.getByRole('button', { name: /continue/i }));

    const otpInput = await screen.findByLabelText(/verification code/i);
    await user.type(otpInput, '654321');
    await user.click(screen.getByRole('button', { name: /verify & create account/i }));

    expect(
      await screen.findByRole('heading', { name: /awaiting admin approval/i })
    ).toBeInTheDocument();
  });

  it('shows a clean user-friendly error when OTP email delivery fails with 503', async () => {
    const user = userEvent.setup();
    apiClient.post.mockRejectedValueOnce({
      response: {
        status: 503,
        data: { error: { code: 'EMAIL_DELIVERY_FAILED', message: 'getaddrinfo ENOTFOUND smtp.example.com' } },
      },
    });

    render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText('First name'), 'Asha');
    await user.type(screen.getByLabelText('Last name'), 'Rao');
    await user.type(screen.getByLabelText('Email'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'Strong@123');
    await user.click(screen.getByRole('button', { name: /continue/i }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/unable to send verification email right now/i);
    expect(alert.textContent).not.toMatch(/getaddrinfo/i);
  });
});
