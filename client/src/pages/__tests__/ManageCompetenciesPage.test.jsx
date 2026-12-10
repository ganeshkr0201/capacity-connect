import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ROLES } from '@shared/constants/roles';
import { ManageCompetenciesPage } from '../ManageCompetenciesPage.jsx';
import { apiClient } from '@/lib/api-client.js';
import * as AuthContextModule from '@/context/AuthContext.jsx';

vi.mock('@/lib/api-client.js', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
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

describe('ManageCompetenciesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: {
        id: 'tr1',
        firstName: 'Vikram',
        lastName: 'Sen',
        email: 'vikram@example.com',
        role: ROLES.TRAINER,
        status: 'active',
      },
      status: 'authenticated',
      logout: vi.fn(),
      logoutAll: vi.fn(),
    });
  });

  it('lists competencies and creates a new competency', async () => {
    const user = userEvent.setup();
    apiClient.get.mockResolvedValue({
      data: {
        success: true,
        data: {
          competencies: [
            { id: 'comp1', name: 'Data Reporting', category: 'Analytics', targetLevel: 3 },
          ],
        },
      },
    });
    apiClient.post.mockResolvedValueOnce({
      data: { success: true, data: { competency: { id: 'comp2', name: 'First Aid' } } },
    });

    renderPage(<ManageCompetenciesPage />);

    expect(await screen.findByText('Data Reporting')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/competency name/i), 'First Aid');
    await user.type(screen.getByLabelText(/category/i), 'Safety');
    await user.click(screen.getByRole('button', { name: /add competency/i }));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        '/competencies',
        expect.objectContaining({
          name: 'First Aid',
          category: 'Safety',
        })
      );
    });
  });
});
