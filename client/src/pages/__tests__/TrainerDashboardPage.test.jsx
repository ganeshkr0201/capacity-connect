import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { ROLES } from '@shared/constants/roles';
import { ROUTES } from '@/config/routes.js';
import { TrainerDashboardPage } from '../TrainerDashboardPage.jsx';

vi.mock('@/lib/api-client.js', () => ({
  apiClient: {
    get: vi.fn().mockResolvedValue({
      data: {
        success: true,
        data: {
          stats: {
            totalCourses: 0,
            publishedCourses: 0,
            enrolledTrainees: 0,
            submissionsToReview: 0,
            averageRating: 0,
          },
          recentActivity: [],
        },
      },
    }),
  },
}));

vi.mock('@/context/AuthContext.jsx', () => ({
  useAuth: () => ({
    user: {
      id: 'trainer-1',
      email: 'trainer@example.com',
      firstName: 'Asha',
      lastName: 'Rao',
      role: ROLES.TRAINER,
      status: 'active',
    },
    logout: vi.fn(),
  }),
}));

describe('TrainerDashboardPage', () => {
  it('renders trainer profile details and links to Course Studio, Competencies, and Profile', () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <TrainerDashboardPage />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(screen.getByRole('heading', { name: /Welcome, Asha Rao/i })).toBeInTheDocument();
    expect(screen.getAllByText('trainer@example.com').length).toBeGreaterThan(0);
    expect(screen.getAllByText(ROLES.TRAINER).length).toBeGreaterThan(0);
    expect(screen.getByText('active')).toBeInTheDocument();

    expect(screen.getByRole('link', { name: /Open Course Studio/i })).toHaveAttribute(
      'href',
      ROUTES.TRAINER_COURSES
    );
    expect(screen.queryByText(/Competencies/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Manage Competencies/i })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Edit Profile/i })).toHaveAttribute(
      'href',
      ROUTES.PROFILE
    );
  });
});
