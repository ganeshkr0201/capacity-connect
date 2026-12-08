import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { ForgotPasswordPage } from '../ForgotPasswordPage.jsx';
import { ResetPasswordPage } from '../ResetPasswordPage.jsx';
import { apiClient } from '@/lib/api-client.js';

vi.mock('@/lib/api-client.js', () => ({
  apiClient: {
    post: vi.fn(),
  },
}));

describe('Forgot & Reset Password Pages', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('ForgotPasswordPage submits email and displays non-enumerating confirmation', async () => {
    const user = userEvent.setup();
    apiClient.post.mockResolvedValueOnce({
      data: { success: true, data: { message: 'Sent' } },
    });

    render(
      <MemoryRouter>
        <ForgotPasswordPage />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText('Email'), 'learner@example.com');
    await user.click(screen.getByRole('button', { name: /send reset code/i }));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith('/auth/forgot-password', {
        email: 'learner@example.com',
      });
    });

    expect(await screen.findByText(/if an account exists/i)).toBeInTheDocument();
  });

  it('ResetPasswordPage submits email, 6-digit code, and new password', async () => {
    const user = userEvent.setup();
    apiClient.post.mockResolvedValueOnce({
      data: { success: true, data: { message: 'Password reset successfully' } },
    });

    render(
      <MemoryRouter>
        <ResetPasswordPage />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText('Email'), 'learner@example.com');
    await user.type(screen.getByLabelText(/reset code/i), '123456');
    await user.type(screen.getByLabelText('New password'), 'NewStrong@123');
    await user.click(screen.getByRole('button', { name: /reset password/i }));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith('/auth/reset-password', {
        email: 'learner@example.com',
        otp: '123456',
        password: 'NewStrong@123',
      });
    });

    expect(await screen.findByText(/password updated/i)).toBeInTheDocument();
  });
});
