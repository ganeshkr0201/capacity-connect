import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ROLES } from '@shared/constants/roles';
import { ProfilePage } from '../ProfilePage.jsx';
import { apiClient } from '@/lib/api-client.js';
import * as AuthContextModule from '@/context/AuthContext.jsx';

vi.mock('@/lib/api-client.js', () => ({
  apiClient: {
    get: vi.fn(),
    patch: vi.fn(),
  },
}));

function renderPage(ui) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe('ProfilePage', () => {
  const mockLogoutAll = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: {
        id: 'u1',
        firstName: 'Asha',
        lastName: 'Rao',
        email: 'asha@example.com',
        role: ROLES.TRAINEE,
        status: 'active',
      },
      status: 'authenticated',
      logout: vi.fn(),
      logoutAll: mockLogoutAll,
    });
  });

  it('loads profile and submits allowed updates via PATCH /users/me', async () => {
    const user = userEvent.setup();
    apiClient.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          user: {
            id: 'u1',
            firstName: 'Asha',
            lastName: 'Rao',
            email: 'asha@example.com',
            bio: '',
            organization: '',
            designation: '',
            role: ROLES.TRAINEE,
            status: 'active',
          },
        },
      },
    });
    apiClient.patch.mockResolvedValueOnce({
      data: {
        success: true,
        data: { user: { id: 'u1', firstName: 'Asha', lastName: 'Rao', bio: 'Safety lead' } },
      },
    });

    renderPage(<ProfilePage />);

    const bioInput = await screen.findByLabelText(/bio/i);
    await user.type(bioInput, 'Safety lead');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(apiClient.patch).toHaveBeenCalledWith(
        '/users/me',
        expect.objectContaining({ bio: 'Safety lead' })
      );
    });
  });
});
