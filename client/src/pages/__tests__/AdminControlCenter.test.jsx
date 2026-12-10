import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ROLES, USER_STATUS } from '@capacity-connect/shared';
import * as AuthContextModule from '@/context/AuthContext.jsx';
import { apiClient } from '@/lib/api-client.js';
import { AdminOverviewPage } from '../admin/AdminOverviewPage.jsx';
import { AdminCoursesPage } from '../admin/AdminCoursesPage.jsx';
import { AdminTicketsPage } from '../admin/AdminTicketsPage.jsx';

vi.mock('@/lib/api-client.js', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

function renderAdmin(ui) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Admin Control Center UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: {
        id: 'admin-1',
        firstName: 'Platform',
        lastName: 'Admin',
        email: 'admin@capacityconnect.in',
        role: ROLES.ADMIN,
        status: USER_STATUS.ACTIVE,
      },
      status: 'authenticated',
      logout: vi.fn(),
      logoutAll: vi.fn(),
    });
  });

  it('AdminOverviewPage renders platform KPI metrics and quick navigation links', async () => {
    apiClient.get.mockResolvedValueOnce({
      data: {
        data: {
          stats: {
            traineesCount: 24,
            trainersCount: 5,
            pendingTrainersCount: 2,
            totalCoursesCount: 8,
            publishedCoursesCount: 6,
            openTicketsCount: 3,
            activeBannersCount: 2,
          },
        },
      },
    });

    renderAdmin(<AdminOverviewPage />);

    expect(await screen.findByText('24')).toBeInTheDocument();
    expect(screen.getByText('Pending Approvals')).toBeInTheDocument();
    expect(screen.getByText('Open Support Tickets')).toBeInTheDocument();
    expect(screen.getByText('Published Courses')).toBeInTheDocument();
  });

  it('AdminCoursesPage lists courses across trainers and updates course status', async () => {
    const user = userEvent.setup();
    apiClient.get.mockResolvedValueOnce({
      data: {
        data: {
          courses: [
            {
              id: 'c-1',
              title: 'Full Stack Generative AI',
              category: 'Artificial Intelligence',
              status: 'draft',
              trainerId: { firstName: 'Hitesh', lastName: 'Choudhary', email: 'hitesh@example.com' },
            },
          ],
        },
      },
    });
    apiClient.patch.mockResolvedValueOnce({
      data: { data: { course: { id: 'c-1', status: 'published' } } },
    });

    renderAdmin(<AdminCoursesPage />);

    expect(await screen.findByText('Full Stack Generative AI')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^publish$/i }));

    await waitFor(() => {
      expect(apiClient.patch).toHaveBeenCalledWith('/admin/courses/c-1/status', {
        status: 'published',
      });
    });
  });

  it('AdminTicketsPage lists support tickets and sends an inline reply that resolves the ticket', async () => {
    const user = userEvent.setup();
    apiClient.get.mockResolvedValueOnce({
      data: {
        data: {
          tickets: [
            {
              id: 'tk-1',
              subject: 'Certificate download issue',
              description: 'Cannot open PDF.',
              status: 'Open',
              userId: { firstName: 'Riya', lastName: 'Singh', email: 'riya@example.com', role: 'trainee' },
              replies: [],
            },
          ],
        },
      },
    });
    apiClient.post.mockResolvedValueOnce({
      data: {
        data: {
          ticket: {
            id: 'tk-1',
            status: 'Resolved',
            replies: [{ id: 'r-1', message: 'Issue resolved, please retry.' }],
          },
        },
      },
    });

    renderAdmin(<AdminTicketsPage />);

    expect(await screen.findByText('Certificate download issue')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /reply & resolve/i }));
    await user.type(
      screen.getByPlaceholderText(/write your support reply/i),
      'Issue resolved, please retry.'
    );
    await user.click(screen.getByRole('button', { name: /send reply/i }));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith('/admin/tickets/tk-1/reply', {
        message: 'Issue resolved, please retry.',
        status: 'Resolved',
      });
    });
  });
});
