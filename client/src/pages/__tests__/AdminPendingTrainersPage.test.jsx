import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ROLES } from '@shared/constants/roles';
import { USER_STATUS } from '@shared/constants/status';
import { AdminPendingTrainersPage } from '../AdminPendingTrainersPage.jsx';
import { apiClient } from '@/lib/api-client.js';
import * as AuthContextModule from '@/context/AuthContext.jsx';

vi.mock('@/lib/api-client.js', () => ({
  apiClient: {
    get: vi.fn(),
    patch: vi.fn(),
    post: vi.fn(),
  },
}));

function renderWithProviders(ui) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe('AdminPendingTrainersPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: {
        id: 'admin1',
        firstName: 'System',
        lastName: 'Admin',
        email: 'admin@example.com',
        role: ROLES.ADMIN,
        status: USER_STATUS?.ACTIVE || 'active',
      },
      status: 'authenticated',
      logout: vi.fn(),
      logoutAll: vi.fn(),
    });
  });

  it('renders pending trainers and approves a trainer', async () => {
    const user = userEvent.setup();
    apiClient.get.mockResolvedValue({
      data: {
        success: true,
        data: {
          trainers: [
            {
              id: 't1',
              firstName: 'Meera',
              lastName: 'Nair',
              email: 'meera@example.com',
              role: 'trainer',
              status: 'pending',
              createdAt: '2026-11-20T10:00:00.000Z',
            },
          ],
          meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
        },
      },
    });
    apiClient.patch.mockResolvedValueOnce({
      data: { success: true, data: { user: { id: 't1', status: 'active' } } },
    });

    renderWithProviders(<AdminPendingTrainersPage />);

    expect(await screen.findAllByText('Meera Nair')).not.toHaveLength(0);
    const approveButtons = screen.getAllByRole('button', { name: /approve/i });
    await user.click(approveButtons[0]);

    await waitFor(() => {
      expect(apiClient.patch).toHaveBeenCalledWith('/admin/trainers/t1/status', {
        status: 'active',
      });
    });
  });

  it('asks for confirmation before rejecting a trainer', async () => {
    const user = userEvent.setup();
    apiClient.get.mockResolvedValue({
      data: {
        success: true,
        data: {
          trainers: [
            {
              id: 't2',
              firstName: 'Arjun',
              lastName: 'Das',
              email: 'arjun@example.com',
              role: 'trainer',
              status: 'pending',
              createdAt: '2026-11-20T10:00:00.000Z',
            },
          ],
          meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
        },
      },
    });
    apiClient.patch.mockResolvedValueOnce({
      data: { success: true, data: { user: { id: 't2', status: 'rejected' } } },
    });

    renderWithProviders(<AdminPendingTrainersPage />);

    expect(await screen.findAllByText('Arjun Das')).not.toHaveLength(0);
    const rejectButtons = screen.getAllByRole('button', { name: /^reject$/i });
    await user.click(rejectButtons[0]);

    expect(apiClient.patch).not.toHaveBeenCalled();
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /confirm reject/i }));

    await waitFor(() => {
      expect(apiClient.patch).toHaveBeenCalledWith('/admin/trainers/t2/status', {
        status: 'rejected',
      });
    });
  });

  it('shows empty state when there are no pending trainers', async () => {
    apiClient.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          trainers: [],
          meta: { page: 1, limit: 10, total: 0, totalPages: 0 },
        },
      },
    });

    renderWithProviders(<AdminPendingTrainersPage />);

    expect(await screen.findByText(/no pending trainers/i)).toBeInTheDocument();
  });

  it('shows error state with retry button and handles 409 STATUS_CONFLICT', async () => {
    const user = userEvent.setup();
    apiClient.get.mockRejectedValueOnce(new Error('Network Error'));

    renderWithProviders(<AdminPendingTrainersPage />);

    expect(await screen.findByText(/unable to load pending trainers/i)).toBeInTheDocument();

    apiClient.get.mockResolvedValue({
      data: {
        success: true,
        data: {
          trainers: [
            {
              id: 't3',
              firstName: 'Kiran',
              lastName: 'Patel',
              email: 'kiran@example.com',
              role: 'trainer',
              status: 'pending',
              createdAt: '2026-11-20T10:00:00.000Z',
            },
          ],
          meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
        },
      },
    });

    await user.click(screen.getByRole('button', { name: /retry/i }));
    expect(await screen.findAllByText('Kiran Patel')).not.toHaveLength(0);

    apiClient.patch.mockRejectedValueOnce({
      response: { status: 409, data: { error: { code: 'STATUS_CONFLICT' } } },
    });

    await user.click(screen.getAllByRole('button', { name: /approve/i })[0]);
    expect(await screen.findByText(/already processed by another admin/i)).toBeInTheDocument();
  });
});
