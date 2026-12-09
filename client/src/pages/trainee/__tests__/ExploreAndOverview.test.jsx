import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { ROLES } from '@shared/constants/roles';
import { apiClient } from '@/lib/api-client.js';
import * as AuthContextModule from '@/context/AuthContext.jsx';
import { ExploreCoursesPage } from '../ExploreCoursesPage.jsx';
import { OverviewPage } from '../OverviewPage.jsx';

vi.mock('@/lib/api-client.js', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

function renderWithProviders(ui, initialEntry = '/trainee/explore') {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[initialEntry]}>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Step 2: ExploreCoursesPage & OverviewPage', () => {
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

  it('ExploreCoursesPage renders promo banner, category tabs, filter toggle, course cards, masterclass, testimonials, and counsellor strip', async () => {
    const user = userEvent.setup();
    apiClient.get.mockImplementation(async (url) => {
      if (url.startsWith('/courses')) {
        return {
          data: {
            success: true,
            data: {
              courses: [
                {
                  id: 'c1',
                  slug: 'safety-foundations',
                  title: 'Safety Foundations',
                  category: 'Safety',
                  difficulty: 'beginner',
                  duration: 12,
                  enrolledCount: 140,
                },
                {
                  id: 'c2',
                  slug: 'cloud-ops',
                  title: 'Cloud Operations',
                  category: 'Cloud',
                  difficulty: 'intermediate',
                  duration: 24,
                  enrolledCount: 85,
                },
              ],
            },
          },
        };
      }
      if (url === '/trainee/explore-meta') {
        return {
          data: {
            success: true,
            data: {
              categories: ['Safety', 'Cloud'],
              masterclass: {
                id: 'ev1',
                title: 'Live Safety Architecture Clinic',
                dateLabel: '18 Dec 2026',
                timeLabel: '6:00 PM IST',
              },
              testimonials: [
                { id: 't1', name: 'Priya S.', outcome: 'Safety Lead', quote: 'Clear structure and labs.' },
                { id: 't2', name: 'Rohan M.', outcome: 'Cloud Engineer', quote: 'Great mentor feedback.' },
              ],
            },
          },
        };
      }
      return { data: { success: true, data: {} } };
    });

    renderWithProviders(<ExploreCoursesPage />, '/trainee/explore');

    expect(await screen.findByText('Choose Your Path')).toBeInTheDocument();
    expect(await screen.findByText('Safety Foundations')).toBeInTheDocument();
    expect(screen.getByText('Cloud Operations')).toBeInTheDocument();
    expect(screen.getByText('Live Safety Architecture Clinic')).toBeInTheDocument();
    expect(screen.getByText('Hear From Our Students')).toBeInTheDocument();
    expect(screen.getByText(/talk to our counsellor/i)).toBeInTheDocument();

    // Filter by category tab
    await user.click(screen.getByRole('tab', { name: 'Safety' }));
    expect(screen.getByText('Safety Foundations')).toBeInTheDocument();
    expect(screen.queryByText('Cloud Operations')).not.toBeInTheDocument();

    // Open filter panel
    await user.click(screen.getByRole('button', { name: /filter/i }));
    expect(screen.getByLabelText(/level/i)).toBeInTheDocument();
  });

  it('OverviewPage renders banner carousel, Resume Learning, Today’s Progress rings, Monthly Progress calendar, and News empty state', async () => {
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
                  courseId: {
                    id: 'c1',
                    slug: 'safety-foundations',
                    title: 'Safety Foundations',
                    lessons: [
                      { _id: 'l1', title: 'PPE Basics' },
                      { _id: 'l2', title: 'Hazard Matrix' },
                    ],
                  },
                  completedLessons: ['l1'],
                  progressPercent: 50,
                },
              ],
            },
          },
        };
      }
      if (url === '/trainee/overview-meta') {
        return {
          data: {
            success: true,
            data: {
              streakDays: 4,
              todayMinutesWatched: 35,
              todayQuestionsAttempted: 8,
              activeDates: [new Date().toISOString().slice(0, 10)],
              banners: [
                { id: 'b1', title: 'New Competency Tracks Open', subtitle: 'Build job-ready skills.' },
                { id: 'b2', title: 'Weekend Live Clinics', subtitle: 'Join mentor Q&A sessions.' },
              ],
              news: [],
            },
          },
        };
      }
      return { data: { success: true, data: {} } };
    });

    renderWithProviders(<OverviewPage />, '/trainee/overview');

    expect(await screen.findByText('New Competency Tracks Open')).toBeInTheDocument();
    expect(await screen.findByText('Resume Learning')).toBeInTheDocument();
    expect(screen.getByText('Safety Foundations')).toBeInTheDocument();
    expect(screen.getByText('1/2 Modules Completed')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /continue learning/i })).toBeInTheDocument();

    expect(screen.getByText("Today's Progress")).toBeInTheDocument();
    expect(screen.getByText('Mins Video Watched')).toBeInTheDocument();
    expect(screen.getByText('Questions Attempted')).toBeInTheDocument();

    expect(screen.getByText('Monthly Progress')).toBeInTheDocument();
    expect(screen.getByText('Mon')).toBeInTheDocument();
    expect(screen.getByText('News Section')).toBeInTheDocument();
    expect(screen.getByText('No new Blogs / News')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /next banner/i }));
    await waitFor(() => {
      expect(screen.getByText('Weekend Live Clinics')).toBeInTheDocument();
    });
  });
});
