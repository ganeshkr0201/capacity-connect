import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ROLES } from '@shared/constants/roles';
import { TraineeCompetenciesPage } from '../TraineeCompetenciesPage.jsx';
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

describe('TraineeCompetenciesPage', () => {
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
      logoutAll: vi.fn(),
    });
  });

  it('displays gap analysis items, recommendations, and updates competency level', async () => {
    const user = userEvent.setup();
    apiClient.get.mockResolvedValue({
      data: {
        success: true,
        data: {
          summary: { totalCompetencies: 1, gapsCount: 1, proficientCount: 0 },
          items: [
            {
              competency: {
                id: 'comp1',
                name: 'Hazard Identification',
                category: 'Safety',
                targetLevel: 3,
              },
              currentLevel: 1,
              targetLevel: 3,
              gap: 2,
              status: 'gap',
              recommendedCourses: [
                {
                  id: 'c1',
                  title: 'Hazard Basics Course',
                  category: 'Safety',
                  difficulty: 'beginner',
                  reason: 'Addresses a 2-level gap in Hazard Identification (Safety)',
                },
              ],
            },
          ],
        },
      },
    });
    apiClient.patch.mockResolvedValueOnce({
      data: { success: true, data: { record: { currentLevel: 2 } } },
    });

    renderPage(<TraineeCompetenciesPage />);

    expect(await screen.findByText('Hazard Identification')).toBeInTheDocument();
    expect(screen.getByText('Hazard Basics Course')).toBeInTheDocument();

    const select = screen.getByLabelText(/current level for hazard identification/i);
    await user.selectOptions(select, '2');

    await waitFor(() => {
      expect(apiClient.patch).toHaveBeenCalledWith('/competencies/me/comp1', {
        currentLevel: 2,
      });
    });
  });
});
