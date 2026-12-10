import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TrainerDashboardPage } from '../../TrainerDashboardPage.jsx';
import { TrainerCoursesPage } from '../../TrainerCoursesPage.jsx';
import { TrainerSubmissionsPage } from '../../TrainerSubmissionsPage.jsx';
import { apiClient } from '@/lib/api-client.js';

vi.mock('@/lib/api-client.js', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock('@/context/AuthContext.jsx', () => ({
  useAuth: () => ({
    user: {
      id: 'tr-1',
      firstName: 'Anita',
      lastName: 'Rao',
      email: 'anita@example.com',
      role: 'trainer',
      status: 'active',
    },
    logout: vi.fn(),
  }),
}));

vi.mock('react-hot-toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

function renderWithProviders(ui, initialRoute = '/trainer') {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[initialRoute]}>
        <Routes>
          <Route path="/trainer" element={ui} />
          <Route path="/trainer/courses" element={ui} />
          <Route path="/trainer/submissions" element={ui} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Step 4: Trainer Portal UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders Trainer Overview in TrainerShell without trainee streak/nag/refer and shows 4 stat cards + recent activity', async () => {
    apiClient.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          stats: {
            totalCourses: 3,
            publishedCourses: 2,
            enrolledTrainees: 42,
            submissionsToReview: 5,
            averageRating: 4.8,
          },
          recentActivity: [
            {
              id: 'act-1',
              type: 'submission',
              title: 'Ravi Verma submitted hazard.pdf',
              subtitle: 'Workplace Safety',
              createdAt: '2026-12-05T10:00:00.000Z',
            },
          ],
        },
      },
    });

    renderWithProviders(<TrainerDashboardPage />, '/trainer');

    // Sidebar items
    expect(screen.getByRole('link', { name: 'Overview' })).toHaveAttribute('href', '/trainer');
    expect(screen.getByRole('link', { name: 'My Courses' })).toHaveAttribute(
      'href',
      '/trainer/courses'
    );
    expect(screen.getByRole('link', { name: 'Submissions' })).toHaveAttribute(
      'href',
      '/trainer/submissions'
    );
    expect(screen.getByRole('link', { name: 'Support' })).toHaveAttribute(
      'href',
      '/trainer/support'
    );

    // No trainee-only topbar widgets
    expect(screen.queryByText(/day streak/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/please complete profile/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/refer & earn/i)).not.toBeInTheDocument();

    // 4 stat cards & recent activity
    expect(await screen.findByText('42')).toBeInTheDocument();
    expect(screen.getByText('Submissions to Review')).toBeInTheDocument();
    expect(screen.getByText('4.8')).toBeInTheDocument();
    expect(screen.getByText('Ravi Verma submitted hazard.pdf')).toBeInTheDocument();
  });

  it('renders Trainer My Courses cards and opens Course Editor with Details, Modules & Lessons, and Settings tabs', async () => {
    const user = userEvent.setup();
    apiClient.get.mockImplementation(async (url) => {
      if (url === '/courses/mine') {
        return {
          data: {
            success: true,
            data: {
              courses: [
                {
                  id: 'c1',
                  title: 'Workplace Safety',
                  description: 'Essential workplace safety practices for teams.',
                  category: 'Safety',
                  difficulty: 'beginner',
                  duration: 6,
                  enrolledCount: 18,
                  status: 'draft',
                  aboutPoints: ['Identify hazards'],
                  phases: [
                    {
                      id: 'ph1',
                      title: 'Phase 1',
                      modules: [
                        {
                          id: 'm1',
                          title: 'Module 01',
                          lectures: [{ id: 'l1', title: 'Intro Video', type: 'video', durationSeconds: 300 }],
                        },
                      ],
                    },
                  ],
                  lessons: [],
                },
              ],
            },
          },
        };
      }
      return { data: { success: true, data: { resources: [], assessments: [], livestream: null } } };
    });

    renderWithProviders(<TrainerCoursesPage />, '/trainer/courses');

    expect(await screen.findByText('Workplace Safety')).toBeInTheDocument();
    expect(screen.getByText(/draft/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /create course/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^edit$/i }));

    expect(screen.getByRole('tab', { name: 'Details' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Modules & Lessons' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Settings' })).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Modules & Lessons' }));
    expect(screen.getByDisplayValue('Module 01')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /add module/i })).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Settings' }));
    expect(screen.getByRole('button', { name: /publish course/i })).toBeInTheDocument();
  });

  it('renders Trainer Submissions and saves marks & feedback via PATCH /trainer/submissions/:id/grade', async () => {
    const user = userEvent.setup();
    apiClient.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          submissions: [
            {
              id: 'sub-1',
              trainee: { id: 'u1', firstName: 'Ravi', lastName: 'Verma', email: 'ravi@example.com' },
              course: { id: 'c1', title: 'Workplace Safety' },
              lessonId: 'asg-1',
              fileName: 'hazard.pdf',
              status: 'awaiting_review',
              maxPoints: 50,
              marks: null,
              feedback: '',
              createdAt: '2026-12-05T10:00:00.000Z',
            },
          ],
        },
      },
    });
    apiClient.patch.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          submission: { id: 'sub-1', status: 'reviewed', marks: 44, feedback: 'Great work' },
        },
      },
    });

    renderWithProviders(<TrainerSubmissionsPage />, '/trainer/submissions');

    expect(await screen.findByText('Ravi Verma')).toBeInTheDocument();
    expect(screen.getByText('Workplace Safety')).toBeInTheDocument();
    expect(screen.getByText('Awaiting review')).toBeInTheDocument();

    const marksInput = screen.getByLabelText(/marks/i);
    const feedbackInput = screen.getByLabelText(/feedback/i);
    await user.clear(marksInput);
    await user.type(marksInput, '44');
    await user.type(feedbackInput, 'Great work');
    await user.click(screen.getByRole('button', { name: /save grade/i }));

    await waitFor(() => {
      expect(apiClient.patch).toHaveBeenCalledWith('/trainer/submissions/sub-1/grade', {
        marks: 44,
        feedback: 'Great work',
      });
    });
  });
});
