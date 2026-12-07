import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { AuthProvider, useAuth } from '../AuthContext.jsx';
import { apiClient } from '@/lib/api-client.js';
import { refreshCoordinator } from '@/lib/refresh-coordinator.js';

vi.mock('@/lib/api-client.js', () => ({
  apiClient: {
    post: vi.fn(),
    get: vi.fn(),
  },
  setAccessTokenGetter: vi.fn(),
  configureRefreshHandler: vi.fn(),
}));

function TestConsumer({ onAuth }) {
  const auth = useAuth();
  onAuth?.(auth);
  return (
    <div>
      <span data-testid="status">{auth.status}</span>
      <span data-testid="email">{auth.user?.email || 'none'}</span>
    </div>
  );
}

describe('AuthContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('restores session on mount via POST /auth/refresh then GET /auth/me', async () => {
    apiClient.post.mockResolvedValueOnce({
      data: { success: true, data: { accessToken: 'token-123' } },
    });
    apiClient.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: { user: { id: 'u1', email: 'trainee@example.com', role: 'trainee', status: 'active' } },
      },
    });

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('authenticated');
    });
    expect(screen.getByTestId('email')).toHaveTextContent('trainee@example.com');
    expect(apiClient.post).toHaveBeenCalledWith('/auth/refresh');
    expect(apiClient.get).toHaveBeenCalledWith('/auth/me');
  });

  it('transitions to unauthenticated when startup refresh fails', async () => {
    apiClient.post.mockRejectedValueOnce(new Error('Unauthorized'));

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('unauthenticated');
    });
    expect(screen.getByTestId('email')).toHaveTextContent('none');
  });

  it('logs out when BroadcastChannel emits SESSION_CLEARED', async () => {
    apiClient.post.mockResolvedValueOnce({
      data: { success: true, data: { accessToken: 'token-123' } },
    });
    apiClient.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: { user: { id: 'u1', email: 'trainee@example.com', role: 'trainee', status: 'active' } },
      },
    });

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('authenticated');
    });

    act(() => {
      refreshCoordinator._notifyListeners({ type: 'SESSION_CLEARED' });
    });

    expect(screen.getByTestId('status')).toHaveTextContent('unauthenticated');
    expect(screen.getByTestId('email')).toHaveTextContent('none');
  });

  it('handles login and logout cleanly', async () => {
    apiClient.post.mockRejectedValueOnce(new Error('No session'));

    let authRef;
    render(
      <AuthProvider>
        <TestConsumer onAuth={(a) => { authRef = a; }} />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('unauthenticated');
    });

    apiClient.post.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          accessToken: 'login-token',
          user: { id: 'u2', email: 'admin@example.com', role: 'admin', status: 'active' },
        },
      },
    });

    await act(async () => {
      await authRef.login({ email: 'admin@example.com', password: 'Password@123' });
    });

    expect(screen.getByTestId('status')).toHaveTextContent('authenticated');
    expect(screen.getByTestId('email')).toHaveTextContent('admin@example.com');

    apiClient.post.mockResolvedValueOnce({ data: { success: true } });

    await act(async () => {
      await authRef.logout();
    });

    expect(screen.getByTestId('status')).toHaveTextContent('unauthenticated');
    expect(screen.getByTestId('email')).toHaveTextContent('none');
  });
});
