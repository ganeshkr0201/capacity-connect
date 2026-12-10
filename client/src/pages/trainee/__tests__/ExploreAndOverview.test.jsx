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

  it('OverviewPage News Section renders at most 4 live tech news items with thumbnails, fallback, and manual refresh', async () => {
    const user = userEvent.setup();
    apiClient.get.mockImplementation(async (url) => {
      if (url === '/enrollments/me') {
        return { data: { success: true, data: { enrollments: [] } } };
      }
      if (url === '/trainee/overview-meta') {
        return { data: { success: true, data: { streakDays: 0, banners: [] } } };
      }
      if (url.startsWith('/news/tech')) {
        return {
          data: {
            success: true,
            data: {
              items: [
                {
                  id: 'hn-1',
                  title: 'React 19 Compiler Deep Dive',
                  url: 'https://dev.to/example/react-19',
                  thumbnailUrl: 'https://media.dev.to/react19.png',
                  source: 'DEV Community',
                  publishedAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
                },
                {
                  id: 'hn-2',
                  title: 'Node 22 Streams',
                  url: 'https://dev.to/example/node-22',
                  thumbnailUrl: null,
                  source: 'DEV Community',
                  publishedAt: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
                },
                {
                  id: 'hn-3',
                  title: 'TypeScript vs JSDoc',
                  url: 'https://dev.to/example/jsdoc',
                  source: 'DEV Community',
                  publishedAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
                },
                {
                  id: 'hn-4',
                  title: 'Vite 6 Bundling',
                  url: 'https://dev.to/example/vite-6',
                  source: 'DEV Community',
                  publishedAt: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
                },
                {
                  id: 'hn-5',
                  title: 'Fifth Article Should Be Hidden',
                  url: 'https://dev.to/example/fifth',
                  source: 'DEV Community',
                  publishedAt: new Date(Date.now() - 50 * 60 * 1000).toISOString(),
                },
              ],
            },
          },
        };
      }
      return { data: { success: true, data: {} } };
    });

    renderWithProviders(<OverviewPage />, '/trainee/overview');

    const articleLink = await screen.findByRole('link', {
      name: /react 19 compiler deep dive/i,
    });
    expect(articleLink).toHaveAttribute('href', 'https://dev.to/example/react-19');
    expect(articleLink).toHaveAttribute('target', '_blank');
    expect(articleLink).toHaveAttribute('rel', 'noopener noreferrer');

    // No "Live" badge and no "DEV Community" source pill
    expect(screen.queryByText(/^Live$/)).not.toBeInTheDocument();
    expect(screen.queryByText(/DEV Community/i)).not.toBeInTheDocument();

    // Capped at 4 items
    expect(screen.queryByText('Fifth Article Should Be Hidden')).not.toBeInTheDocument();
    const thumbs = screen.getAllByTestId('news-thumbnail');
    expect(thumbs).toHaveLength(4);
    expect(thumbs[0]).toHaveAttribute('src', 'https://media.dev.to/react19.png');
    expect(thumbs[0]).toHaveAttribute('loading', 'lazy');
    expect(thumbs[1].getAttribute('src')).toBeTruthy();

    const refreshBtn = screen.getByRole('button', { name: /refresh tech news/i });
    await user.click(refreshBtn);
    await waitFor(() => {
      expect(apiClient.get).toHaveBeenCalledWith('/news/tech?refresh=true');
    });
  });

  it('removes AI sparkles/wording from ExploreCoursesPage and SkillGapAnalyzerCard and renders colorful Flaticon icons', async () => {
    apiClient.get.mockImplementation(async (url) => {
      if (url.startsWith('/courses')) {
        return { data: { success: true, data: { courses: [] } } };
      }
      if (url === '/trainee/explore-meta') {
        return { data: { success: true, data: { categories: [], testimonials: [] } } };
      }
      return { data: { success: true, data: {} } };
    });

    renderWithProviders(<ExploreCoursesPage />, '/trainee/explore');

    expect(await screen.findByText(/Structured Learning Tracks/i)).toBeInTheDocument();
    expect(screen.queryByText(/Competency-First Tracks/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/AI Skill Matcher/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Resume & Stack Course Match/i)).toBeInTheDocument();

    const flaticonImgs = document.querySelectorAll('img[src*="cdn-icons-png.flaticon.com"]');
    expect(flaticonImgs.length).toBeGreaterThanOrEqual(2);
  });

  it('renders CourseCard category label, tabular-nums enrolled count, and colorful Flaticon topic icon when thumbnail is absent', async () => {
    apiClient.get.mockImplementation(async (url) => {
      if (url.startsWith('/courses')) {
        return {
          data: {
            success: true,
            data: {
              courses: [
                {
                  id: 'c-js',
                  slug: 'js-beginners',
                  title: 'JavaScript Fundamentals',
                  category: 'JavaScript',
                  duration: 12,
                  enrolledCount: 25,
                },
              ],
            },
          },
        };
      }
      if (url === '/trainee/explore-meta') {
        return { data: { success: true, data: { categories: [], testimonials: [] } } };
      }
      return { data: { success: true, data: {} } };
    });

    renderWithProviders(<ExploreCoursesPage />, '/trainee/explore');

    expect(await screen.findByText('JavaScript Fundamentals')).toBeInTheDocument();
    expect(screen.getAllByText('JavaScript').length).toBeGreaterThanOrEqual(2);
    const enrolledText = screen.getByText('25 enrolled');
    expect(enrolledText.className).toContain('tabular-nums');
    const jsIcon = screen.getByAltText('JavaScript Fundamentals icon');
    expect(jsIcon).toHaveAttribute('src', expect.stringContaining('cdn-icons-png.flaticon.com'));
  });
});
