import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { ROLES } from '@shared/constants/roles';
import { apiClient } from '@/lib/api-client.js';
import * as AuthContextModule from '@/context/AuthContext.jsx';
import { MyCoursesPage } from '../MyCoursesPage.jsx';
import { SupportPage } from '../SupportPage.jsx';

vi.mock('@/lib/api-client.js', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

function renderWithProviders(ui, initialEntry = '/trainee/my-courses') {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[initialEntry]}>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Step 3: MyCoursesPage & SupportPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: {
        id: 'u1',
        firstName: 'Asha',
        lastName: 'Rao',
        email: 'asha@example.com',
        role: ROLES.TRAINEE,
      },
      logout: vi.fn(),
    });
  });

  it('MyCoursesPage filters All vs In Progress courses, renders Need assistance card and Upcoming Events empty state', async () => {
    const user = userEvent.setup();
    apiClient.get.mockImplementation(async (url) => {
      if (url === '/enrollments/me') {
        return {
          data: {
            success: true,
            data: {
              enrollments: [
                {
                  id: 'e1',
                  status: 'in_progress',
                  progressPercent: 40,
                  completedLessons: ['l1'],
                  courseId: {
                    id: 'c1',
                    title: 'Active Safety Course',
                    lessons: [{ _id: 'l1', title: 'Intro' }, { _id: 'l2', title: 'Lab' }],
                  },
                },
                {
                  id: 'e2',
                  status: 'completed',
                  progressPercent: 100,
                  completedLessons: ['l3'],
                  courseId: {
                    id: 'c2',
                    title: 'Completed Cloud Course',
                    lessons: [{ _id: 'l3', title: 'Final' }],
                  },
                },
              ],
            },
          },
        };
      }
      if (url === '/trainee/events/upcoming') {
        return { data: { success: true, data: { events: [] } } };
      }
      return { data: { success: true, data: {} } };
    });

    renderWithProviders(<MyCoursesPage />, '/trainee/my-courses');

    expect(await screen.findByText('Active Safety Course')).toBeInTheDocument();
    expect(screen.getByText('Completed Cloud Course')).toBeInTheDocument();
    expect(screen.getByText('Need assistance?')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /\+91 6205106008/i })).toHaveAttribute(
      'href',
      'tel:+916205106008'
    );
    expect(screen.getByRole('button', { name: /request a callback/i })).toBeInTheDocument();
    expect(screen.getByText('Upcoming Events')).toBeInTheDocument();
    expect(
      screen.getByText(/enroll in a course or masterclass to view upcoming classes/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'In Progress' }));
    expect(screen.getByText('Active Safety Course')).toBeInTheDocument();
    expect(screen.queryByText('Completed Cloud Course')).not.toBeInTheDocument();
  });

  it('SupportPage renders Help Centre accordion with Show More, creates a ticket via Contact Us, and lists My Issues', async () => {
    const user = userEvent.setup();
    apiClient.get.mockImplementation(async (url) => {
      if (url === '/trainee/tickets') {
        return {
          data: {
            success: true,
            data: {
              tickets: [
                {
                  id: 'tk1',
                  subject: 'Video buffering on Lesson 2',
                  status: 'Open',
                  createdAt: new Date().toISOString(),
                },
              ],
            },
          },
        };
      }
      return { data: { success: true, data: {} } };
    });
    apiClient.post.mockResolvedValueOnce({
      data: {
        success: true,
        data: { ticket: { id: 'tk2', subject: 'Certificate question', status: 'Open' } },
      },
    });

    renderWithProviders(<SupportPage />, '/trainee/support');

    expect(screen.getByText('Where can I see the course information?')).toBeInTheDocument();
    expect(screen.getByText('How to join the live class?')).toBeInTheDocument();
    expect(screen.getByText('Where do I find the recorded classes?')).toBeInTheDocument();
    expect(screen.getByText('When will the course start?')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /show more/i }));
    expect(screen.getByText(/how do i earn my certificate/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /contact us/i }));
    await user.type(screen.getByLabelText(/subject/i), 'Certificate question');
    await user.type(screen.getByLabelText(/describe your issue/i), 'When is the remedial quiz?');
    await user.click(screen.getByRole('button', { name: /submit ticket/i }));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith('/trainee/tickets', {
        subject: 'Certificate question',
        description: 'When is the remedial quiz?',
      });
    });

    await user.click(screen.getByRole('tab', { name: 'My Issues' }));
    expect(await screen.findByText('Video buffering on Lesson 2')).toBeInTheDocument();
    expect(screen.getByText('Open')).toBeInTheDocument();
  });

  it('scopes traineeTickets query by userId so switching accounts in the same QueryClient never leaks previous user tickets', async () => {
    const user = userEvent.setup();
    const sharedQc = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: 5 * 60 * 1000 } },
    });

    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: { id: 'u-riya', firstName: 'Riya', lastName: 'Singh', role: ROLES.TRAINEE },
      logout: vi.fn(),
    });

    apiClient.get.mockImplementation(async (url) => {
      if (url === '/trainee/tickets') {
        return {
          data: {
            success: true,
            data: {
              tickets: [{ id: 'tk-riya', subject: 'Riya private issue', status: 'Open' }],
            },
          },
        };
      }
      return { data: { success: true, data: {} } };
    });

    const { unmount } = render(
      <QueryClientProvider client={sharedQc}>
        <MemoryRouter initialEntries={['/trainee/support']}>
          <SupportPage />
        </MemoryRouter>
      </QueryClientProvider>
    );

    await user.click(screen.getByRole('tab', { name: 'My Issues' }));
    expect(await screen.findByText('Riya private issue')).toBeInTheDocument();
    unmount();

    // Switch to Rishabh using the same QueryClient (simulating in-SPA account switch)
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: { id: 'u-rishabh', firstName: 'Rishabh', lastName: 'Singh', role: ROLES.TRAINEE },
      logout: vi.fn(),
    });
    apiClient.get.mockImplementation(async (url) => {
      if (url === '/trainee/tickets') {
        return {
          data: {
            success: true,
            data: {
              tickets: [{ id: 'tk-rishabh', subject: 'Rishabh own issue', status: 'Open' }],
            },
          },
        };
      }
      return { data: { success: true, data: {} } };
    });

    render(
      <QueryClientProvider client={sharedQc}>
        <MemoryRouter initialEntries={['/trainee/support']}>
          <SupportPage />
        </MemoryRouter>
      </QueryClientProvider>
    );

    await user.click(screen.getByRole('tab', { name: 'My Issues' }));
    expect(await screen.findByText('Rishabh own issue')).toBeInTheDocument();
    expect(screen.queryByText('Riya private issue')).not.toBeInTheDocument();
  });

  it('renders ticket description, Resolved badge, and support replies under each issue in My Issues', async () => {
    const user = userEvent.setup();
    apiClient.get.mockImplementation(async (url) => {
      if (url === '/trainee/tickets') {
        return {
          data: {
            success: true,
            data: {
              tickets: [
                {
                  id: 'tk-resolved',
                  subject: 'Testing - We can reply issue or not?',
                  description: 'Need help with my certificate.',
                  status: 'Resolved',
                  createdAt: new Date().toISOString(),
                  resolvedAt: new Date().toISOString(),
                  replies: [
                    {
                      id: 'rep-1',
                      senderRole: 'admin',
                      senderName: 'Capacity Connect Support',
                      message: 'Your certificate issue is resolved. Please refresh and download.',
                      createdAt: new Date().toISOString(),
                    },
                  ],
                },
              ],
            },
          },
        };
      }
      return { data: { success: true, data: {} } };
    });

    renderWithProviders(<SupportPage />, '/trainee/support');
    await user.click(screen.getByRole('tab', { name: 'My Issues' }));

    expect(await screen.findByText('Testing - We can reply issue or not?')).toBeInTheDocument();
    expect(screen.getByText('Resolved')).toBeInTheDocument();
    expect(screen.getByText('Need help with my certificate.')).toBeInTheDocument();
    expect(
      screen.getByText('Your certificate issue is resolved. Please refresh and download.')
    ).toBeInTheDocument();
  });
});
