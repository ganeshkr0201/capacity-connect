import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ROLES } from '@shared/constants/roles';
import { TraineeCoursesPage } from '../TraineeCoursesPage.jsx';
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

describe('TraineeCoursesPage', () => {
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

  it('lists published courses and enrolls trainee in one click', async () => {
    const user = userEvent.setup();
    apiClient.get.mockImplementation(async (url) => {
      if (url === '/enrollments/me') {
        return { data: { success: true, data: { enrollments: [] } } };
      }
      return {
        data: {
          success: true,
          data: {
            courses: [
              {
                id: 'c1',
                title: 'Hazard Basics',
                description: 'Core workplace safety training.',
                category: 'Safety',
                difficulty: 'beginner',
                lessons: [{ _id: 'l1', title: 'Intro' }],
              },
            ],
            meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
          },
        },
      };
    });
    apiClient.post.mockResolvedValueOnce({
      data: { success: true, data: { enrollment: { id: 'e1' }, alreadyEnrolled: false } },
    });

    renderPage(<TraineeCoursesPage />);

    expect(await screen.findByText('Hazard Basics')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^enroll$/i }));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith('/courses/c1/enroll');
    });
  });
});
