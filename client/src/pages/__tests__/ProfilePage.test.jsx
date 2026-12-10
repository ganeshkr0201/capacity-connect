import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ROLES, USER_STATUS } from '@capacity-connect/shared';
import { ProfilePage } from '../ProfilePage.jsx';
import { TrainerProfilePage } from '../TrainerProfilePage.jsx';
import { TraineeProfilePage } from '../TraineeProfilePage.jsx';
import { apiClient } from '@/lib/api-client.js';

vi.mock('@/lib/api-client.js', () => ({
  apiClient: {
    get: vi.fn(),
    patch: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}));

const mockLogoutAll = vi.fn();
let mockAuthUser = {
  id: 'u-1',
  firstName: 'Kavita',
  lastName: 'Nair',
  email: 'kavita@example.com',
  role: ROLES.TRAINER,
  status: USER_STATUS.ACTIVE,
};

vi.mock('@/context/AuthContext.jsx', () => ({
  useAuth: () => ({
    user: mockAuthUser,
    setUser: vi.fn(),
    logout: vi.fn(),
    logoutAll: mockLogoutAll,
  }),
}));

function renderWithRouter(ui, initialRoute = '/profile') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialRoute]}>
        <Routes>
          <Route path="/profile" element={ui} />
          <Route path="/trainers/:id" element={ui} />
          <Route path="/trainees/:id" element={ui} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('ProfilePage & TrainerProfilePage (Step 2)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuthUser = {
      id: 'u-1',
      firstName: 'Kavita',
      lastName: 'Nair',
      email: 'kavita@example.com',
      role: ROLES.TRAINER,
      status: USER_STATUS.ACTIVE,
    };
  });

  it('renders owner trainer profile hero, completeness card, badges, non-zero stats, tab bar, about, and account section', async () => {
    apiClient.get.mockResolvedValueOnce({
      data: {
        data: {
          profile: {
            id: 'u-1',
            firstName: 'Kavita',
            lastName: 'Nair',
            email: 'kavita@example.com',
            role: ROLES.TRAINER,
            status: USER_STATUS.ACTIVE,
            headline: 'Cloud and DevOps trainer',
            designation: 'Principal Architect',
            organization: 'CloudScale',
            photoUrl: null,
            bio: 'Line 1\nLine 2\nLine 3\nLine 4\nLine 5\nLine 6\nLine 7',
            languages: [
              { name: 'English', level: 'Fluent' },
              { name: 'Hindi', level: 'Native' },
            ],
            skills: ['Kubernetes', 'Terraform', 'Docker'],
            socialLinks: {
              linkedin: 'https://linkedin.com/in/kavitanair',
              github: 'https://github.com/kavitanair',
            },
            showEmail: false,
            shareProgress: true,
            experience: [],
            education: [],
            badges: [{ key: 'course_creator', title: 'Course creator', subtitle: 'PUBLISHED AUTHOR' }],
            stats: { coursesCount: 3, learnersCount: 0, averageRating: 4.8 },
            completeness: {
              percentage: 67,
              completedCount: 4,
              totalCount: 6,
              missing: [{ key: 'photo', label: 'Profile photo' }],
            },
            courses: [],
            reviews: { averageRating: 4.8, totalCount: 0, breakdown: {}, items: [] },
          },
        },
      },
    });

    renderWithRouter(<ProfilePage />);

    expect(await screen.findByRole('heading', { name: 'Kavita Nair' })).toBeInTheDocument();
    expect(screen.getByText('Cloud and DevOps trainer')).toBeInTheDocument();
    expect(screen.getByText('Principal Architect at CloudScale')).toBeInTheDocument();

    // Portrait fallback
    const portrait = screen.getByAltText(/Kavita Nair/i);
    expect(portrait).toHaveAttribute('src', '/home/avatar-placeholder.svg');

    // Languages with Native green pill
    expect(screen.getByText(/Speaks:/i)).toBeInTheDocument();
    expect(screen.getByText('Native').className).toContain('emerald');

    // Earned badge shown; unearned omitted
    expect(screen.getByText('Course creator')).toBeInTheDocument();
    expect(screen.queryByText('Top rated')).not.toBeInTheDocument();

    // Non-zero stats shown; zero stats (learnersCount: 0) hidden
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('4.8')).toBeInTheDocument();
    expect(screen.queryByText('Learners')).not.toBeInTheDocument();

    // Owner completeness card & Edit profile button
    expect(screen.getByRole('button', { name: /edit profile/i })).toBeInTheDocument();
    expect(screen.getByText(/67%/)).toBeInTheDocument();

    // Dismiss completeness card
    await userEvent.click(screen.getByRole('button', { name: /dismiss completeness/i }));
    expect(screen.queryByText(/67%/)).not.toBeInTheDocument();

    // Trainer tabs
    const nav = screen.getByRole('navigation', { name: /profile sections/i });
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'About' })).toHaveAttribute('aria-current', 'location');
    expect(screen.getByRole('link', { name: 'Office hours' })).toBeInTheDocument();

    // Email hidden when showEmail is false in Contact Details, social links have noopener noreferrer nofollow
    expect(screen.queryByText('EMAIL ADDRESS')).not.toBeInTheDocument();
    const linkedin = screen.getByRole('link', { name: /linkedin/i });
    expect(linkedin).toHaveAttribute('rel', 'noopener noreferrer nofollow');

    // Skills chips
    expect(screen.getByText('Kubernetes')).toBeInTheDocument();

    // Account section with Sign out of all devices confirmation
    const signOutBtn = screen.getByRole('button', { name: /sign out of all devices/i });
    await userEvent.click(signOutBtn);
    const confirmBtn = await screen.findByRole('button', { name: /confirm sign out/i });
    await userEvent.click(confirmBtn);
    await waitFor(() => expect(mockLogoutAll).toHaveBeenCalledOnce());
  });

  it('hides edit controls, account section, and empty tabs for visitors on /trainers/:id', async () => {
    mockAuthUser = {
      id: 'u-trainee',
      firstName: 'Arjun',
      lastName: 'Verma',
      email: 'arjun@example.com',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    };

    apiClient.get.mockResolvedValueOnce({
      data: {
        data: {
          trainer: {
            id: 't-1',
            name: 'Kavita Nair',
            firstName: 'Kavita',
            lastName: 'Nair',
            role: ROLES.TRAINER,
            headline: 'Cloud Trainer',
            bio: 'Experienced mentor.',
            avatarUrl: null,
            profilePicture: null,
            languages: [],
            skills: ['Docker'],
            socialLinks: { linkedin: 'https://linkedin.com/in/kavita' },
            experience: [],
            education: [],
            officeHours: null,
            publishedCoursesCount: 1,
            courses: [
              { id: 'c-1', slug: 'docker-101', title: 'Docker Fundamentals', category: 'DevOps' },
            ],
            isOwner: false,
          },
        },
      },
    });

    renderWithRouter(<TrainerProfilePage />, '/trainers/t-1');

    expect(await screen.findByRole('heading', { name: 'Kavita Nair' })).toBeInTheDocument();
    expect(apiClient.get).toHaveBeenCalledWith('/public/trainers/t-1');
    expect(screen.queryByRole('button', { name: /edit profile/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /sign out of all devices/i })).not.toBeInTheDocument();
    expect(screen.queryByText('EMAIL ADDRESS')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Submissions' })).not.toBeInTheDocument();

    // Public Navbar & Footer present
    expect(screen.getByRole('contentinfo')).toHaveTextContent(
      'Capacity Connect Pvt. Ltd. © All Rights Reserved.'
    );
    expect(screen.getByText('Docker Fundamentals')).toBeInTheDocument();
    expect(screen.getByText('Docker')).toBeInTheDocument();
  });

  it('renders Experience, Education, Courses, Reviews (with Show more & Report), and Office hours', async () => {
    const reviews = Array.from({ length: 7 }, (_, i) => ({
      id: `rev-${i + 1}`,
      reviewerName: `Learner${i + 1} K.`,
      courseTitle: 'Kubernetes Mastery',
      rating: i === 0 ? 4 : 5,
      comment: `Helpful lesson ${i + 1}`,
      createdAt: '2026-12-01T10:00:00.000Z',
    }));

    apiClient.get.mockResolvedValueOnce({
      data: {
        data: {
          profile: {
            id: 'u-1',
            firstName: 'Kavita',
            lastName: 'Nair',
            email: 'kavita@example.com',
            role: ROLES.TRAINER,
            status: USER_STATUS.ACTIVE,
            headline: 'Cloud Trainer',
            bio: 'Experienced mentor.',
            languages: [],
            skills: ['Kubernetes'],
            socialLinks: {},
            experience: [
              {
                id: 'exp-new',
                title: 'Principal Trainer',
                organization: 'CloudScale',
                employmentType: 'Full time',
                location: 'Bengaluru',
                startMonth: 1,
                startYear: 2023,
                current: true,
              },
              {
                id: 'exp-old',
                title: 'Cloud Engineer',
                organization: 'Alpha',
                employmentType: 'Contract',
                location: 'Pune',
                startMonth: 2,
                startYear: 2019,
                endMonth: 11,
                endYear: 2022,
                current: false,
              },
            ],
            education: [
              {
                id: 'edu-1',
                degree: 'M.Tech',
                institution: 'IIT Bombay',
                fieldOfStudy: 'Distributed Systems',
                startYear: 2015,
                endYear: 2017,
              },
            ],
            courses: [
              {
                id: 'c-1',
                title: 'Kubernetes Mastery',
                slug: 'kubernetes-mastery',
                duration: 12,
                enrolledCount: 42,
                status: 'published',
              },
            ],
            reviews: {
              averageRating: 4.9,
              totalCount: 7,
              breakdown: { 5: 6, 4: 1, 3: 0, 2: 0, 1: 0 },
              items: reviews,
            },
            officeHours: {
              timezone: 'IST',
              note: 'Join for live Q&A',
              slots: [{ day: 'Mon', startTime: '18:00', endTime: '19:30' }],
            },
            badges: [],
            stats: { coursesCount: 1, learnersCount: 42, averageRating: 4.9 },
            completeness: { percentage: 100, completedCount: 6, totalCount: 6, missing: [] },
          },
        },
      },
    });
    apiClient.post.mockResolvedValueOnce({ data: { success: true } });

    renderWithRouter(<ProfilePage />);

    expect(await screen.findByRole('heading', { name: 'Work Experience' })).toBeInTheDocument();
    // Oldest first, Present last
    const expTitles = screen.getAllByTestId('experience-title').map((el) => el.textContent);
    expect(expTitles).toEqual(['Cloud Engineer', 'Principal Trainer']);
    expect(screen.getByText(/CloudScale/)).toBeInTheDocument();
    expect(screen.getByText(/\(Full time\)/)).toBeInTheDocument();
    expect(screen.getByText(/2023 – Present/)).toBeInTheDocument();

    // Education
    expect(screen.getByRole('heading', { name: 'Education' })).toBeInTheDocument();
    expect(screen.getByText('M.Tech')).toBeInTheDocument();
    expect(screen.getByText('IIT Bombay')).toBeInTheDocument();

    // Courses
    expect(screen.getByRole('link', { name: /Kubernetes Mastery/i })).toBeInTheDocument();

    // Reviews: first 5 shown initially, Show more reveals remaining 2
    expect(screen.getByText('Helpful lesson 1')).toBeInTheDocument();
    expect(screen.queryByText('Helpful lesson 6')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /show more/i }));
    expect(screen.getByText('Helpful lesson 6')).toBeInTheDocument();

    // Report review
    const reportButtons = screen.getAllByRole('button', { name: /report/i });
    await userEvent.click(reportButtons[0]);
    const reasonInput = screen.getByLabelText(/reason/i);
    await userEvent.type(reasonInput, 'Contains spam link');
    await userEvent.click(screen.getByRole('button', { name: /submit report/i }));
    await waitFor(() =>
      expect(apiClient.post).toHaveBeenCalledWith('/profiles/reviews/rev-1/report', {
        reason: 'Contains spam link',
      })
    );

    // Office hours
    expect(screen.getByRole('heading', { name: 'Office hours' })).toBeInTheDocument();
    expect(screen.getByText('IST')).toBeInTheDocument();
    expect(screen.getByText('18:00 – 19:30')).toBeInTheDocument();
  });

  it('supports editing profile, inline Zod validation on social links, unsaved changes guard, and photo removal', async () => {
    apiClient.get.mockImplementation((url) => {
      if (url === '/competencies') {
        return Promise.resolve({
          data: {
            data: {
              competencies: [
                { id: 'comp-1', name: 'Kubernetes' },
                { id: 'comp-2', name: 'Terraform' },
              ],
            },
          },
        });
      }
      return Promise.resolve({
        data: {
          data: {
            profile: {
              id: 'u-1',
              firstName: 'Kavita',
              lastName: 'Nair',
              email: 'kavita@example.com',
              role: ROLES.TRAINER,
              status: USER_STATUS.ACTIVE,
              headline: 'Cloud Trainer',
              photoUrl: '/api/v1/profiles/photos/abc',
              bio: 'Bio text',
              languages: [{ name: 'English', level: 'Fluent' }],
              skills: ['Kubernetes'],
              socialLinks: {},
              experience: [],
              education: [],
              courses: [],
              reviews: { averageRating: 0, totalCount: 0, breakdown: {}, items: [] },
              badges: [],
              stats: {},
              completeness: { percentage: 50, completedCount: 3, totalCount: 6, missing: [] },
            },
          },
        },
      });
    });

    apiClient.patch.mockResolvedValue({
      data: {
        data: {
          profile: {
            id: 'u-1',
            firstName: 'Kavita',
            lastName: 'Nair',
            email: 'kavita@example.com',
            role: ROLES.TRAINER,
            status: USER_STATUS.ACTIVE,
            headline: 'Staff Cloud Trainer',
            photoUrl: '/api/v1/profiles/photos/abc',
            bio: 'Bio text',
            languages: [{ name: 'English', level: 'Fluent' }],
            skills: ['Kubernetes'],
            socialLinks: {},
            experience: [],
            education: [],
            courses: [],
            reviews: { averageRating: 0, totalCount: 0, breakdown: {}, items: [] },
            badges: [],
            stats: {},
            completeness: { percentage: 50, completedCount: 3, totalCount: 6, missing: [] },
          },
        },
      },
    });
    apiClient.delete.mockResolvedValue({
      data: {
        data: {
          photoUrl: null,
          profile: {
            id: 'u-1',
            firstName: 'Kavita',
            lastName: 'Nair',
            email: 'kavita@example.com',
            role: ROLES.TRAINER,
            status: USER_STATUS.ACTIVE,
            photoUrl: null,
            experience: [],
            education: [],
            courses: [],
            reviews: { averageRating: 0, totalCount: 0, breakdown: {}, items: [] },
            badges: [],
            stats: {},
            completeness: { percentage: 33, completedCount: 2, totalCount: 6, missing: [] },
          },
        },
      },
    });

    renderWithRouter(<ProfilePage />);

    // Open Edit profile modal, type headline, test unsaved changes guard
    const editBtn = await screen.findByRole('button', { name: /edit profile/i });
    await userEvent.click(editBtn);

    const headlineInput = screen.getByLabelText(/headline/i);
    await userEvent.clear(headlineInput);
    await userEvent.type(headlineInput, 'Staff Cloud Trainer');

    // Attempt to close while dirty -> shows unsaved warning
    await userEvent.click(screen.getByRole('button', { name: /close modal/i }));
    expect(screen.getByText(/unsaved changes/i)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /keep editing/i }));

    // Save
    await userEvent.click(screen.getByRole('button', { name: /save changes/i }));
    await waitFor(() =>
      expect(apiClient.patch).toHaveBeenCalledWith(
        '/profiles/me',
        expect.objectContaining({ headline: 'Staff Cloud Trainer' })
      )
    );

    // Open Edit About modal and verify inline Zod validation for bad LinkedIn URL
    await userEvent.click(screen.getByRole('button', { name: /edit about section/i }));
    const linkedinInput = screen.getByLabelText(/linkedin/i);
    await userEvent.type(linkedinInput, 'https://evil.com/in/kavita');
    await userEvent.click(screen.getByRole('button', { name: /save about/i }));
    expect(await screen.findByText(/linkedin\.com/i)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /close modal/i }));
    const discardBtn = screen.queryByRole('button', { name: /discard/i });
    if (discardBtn) await userEvent.click(discardBtn);

    // Open Change photo modal & click Remove photo
    await userEvent.click(screen.getByRole('button', { name: /change photo/i }));
    await userEvent.click(screen.getByRole('button', { name: /remove photo/i }));
    await waitFor(() => expect(apiClient.delete).toHaveBeenCalledWith('/profiles/me/photo'));
  });

  it('renders trainee Learning, Skills, Certificates, and privacy toggles for owner', async () => {
    mockAuthUser = {
      id: 'u-trainee',
      firstName: 'Arjun',
      lastName: 'Verma',
      email: 'arjun@example.com',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    };

    apiClient.get.mockResolvedValueOnce({
      data: {
        data: {
          profile: {
            id: 'u-trainee',
            firstName: 'Arjun',
            lastName: 'Verma',
            email: 'arjun@example.com',
            role: ROLES.TRAINEE,
            status: USER_STATUS.ACTIVE,
            headline: 'DevOps Learner',
            bio: 'Learning cloud native.',
            languages: [{ name: 'English', level: 'Fluent' }],
            skills: ['Docker'],
            socialLinks: {},
            showEmail: false,
            shareProgress: true,
            experience: [],
            education: [],
            badges: [
              { key: 'day_streak', title: 'Day streak', subtitle: '7 DAYS' },
              { key: 'gap_closed', title: 'Gap closed', subtitle: 'TARGET MET' },
            ],
            stats: { coursesCompleted: 1, lessonsCompleted: 8, dayStreak: 7 },
            completeness: { percentage: 83, completedCount: 5, totalCount: 6, missing: [] },
            learning: [
              {
                enrollmentId: 'enr-1',
                courseId: 'c-1',
                courseTitle: 'Kubernetes Mastery',
                courseSlug: 'kubernetes-mastery',
                status: 'completed',
                progressPercent: 100,
              },
              {
                enrollmentId: 'enr-2',
                courseId: 'c-2',
                courseTitle: 'Terraform Basics',
                courseSlug: 'terraform-basics',
                status: 'enrolled',
                progressPercent: 45,
              },
            ],
            competencySkills: {
              openGapsCount: 1,
              items: [
                {
                  id: 'tc-1',
                  competencyId: 'comp-1',
                  name: 'Container Security',
                  category: 'Cloud',
                  currentLevel: 2,
                  targetLevel: 4,
                  gap: 2,
                },
              ],
            },
            certificates: [
              {
                id: 'cert-1',
                courseId: 'c-1',
                courseTitle: 'Kubernetes Mastery',
                issuedAt: '2026-12-01T10:00:00.000Z',
              },
            ],
          },
        },
      },
    });
    apiClient.patch.mockResolvedValueOnce({
      data: {
        data: {
          profile: {
            id: 'u-trainee',
            firstName: 'Arjun',
            lastName: 'Verma',
            email: 'arjun@example.com',
            role: ROLES.TRAINEE,
            status: USER_STATUS.ACTIVE,
            shareProgress: false,
            showEmail: false,
          },
        },
      },
    });

    renderWithRouter(<ProfilePage />);

    expect(await screen.findByRole('heading', { name: 'Learning' })).toBeInTheDocument();
    expect(screen.getAllByText('Kubernetes Mastery').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('45%')).toBeInTheDocument();

    // Skills & Open gaps
    expect(screen.getByRole('heading', { name: 'Skills' })).toBeInTheDocument();
    expect(screen.getByText('Container Security')).toBeInTheDocument();
    expect(screen.getByText(/1 open gap/i)).toBeInTheDocument();

    // Certificates
    expect(screen.getByRole('heading', { name: 'Certificates' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /download/i })).toBeInTheDocument();

    // Privacy toggle in Account section
    const shareToggle = screen.getByRole('checkbox', {
      name: /share progress with my trainers/i,
    });
    expect(shareToggle).toBeChecked();
    await userEvent.click(shareToggle);
    await waitFor(() =>
      expect(apiClient.patch).toHaveBeenCalledWith('/profiles/me', {
        shareProgress: false,
      })
    );
  });

  it('hides Learning, Skills, and Certificates on /trainees/:id when shareProgress is off', async () => {
    apiClient.get.mockResolvedValueOnce({
      data: {
        data: {
          trainee: {
            id: 'u-trainee',
            firstName: 'Arjun',
            lastName: 'Verma',
            role: ROLES.TRAINEE,
            headline: 'DevOps Learner',
            bio: 'Learning cloud native.',
            languages: [],
            skills: ['Docker'],
            socialLinks: {},
            showEmail: false,
            shareProgress: false,
            experience: [],
            education: [],
            badges: [],
            stats: { coursesCompleted: 1, lessonsCompleted: 8, dayStreak: 7 },
            learning: [],
            competencySkills: null,
            isOwner: false,
          },
        },
      },
    });

    renderWithRouter(<TraineeProfilePage />, '/trainees/u-trainee');

    expect(await screen.findByRole('heading', { name: 'Arjun Verma' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Learning' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Skills' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Certificates' })).not.toBeInTheDocument();
  });

  it('renders responsive hero stats grid, balanced padding, and overflow-safe tab bar without awkward wrapping', async () => {
    mockAuthUser = {
      id: 'u-trainee',
      firstName: 'Rishab',
      lastName: 'Singh',
      email: 'rishab@example.com',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    };

    apiClient.get.mockResolvedValueOnce({
      data: {
        data: {
          profile: {
            id: 'u-trainee',
            firstName: 'Rishab',
            lastName: 'Singh',
            email: 'rishab@example.com',
            role: ROLES.TRAINEE,
            status: USER_STATUS.ACTIVE,
            headline: 'Full Stack Developer',
            designation: 'Student',
            organization: 'Lovely Professional Student',
            photoUrl: null,
            bio: 'Building full-stack apps.',
            languages: [
              { name: 'Hindi', level: 'Native' },
              { name: 'English', level: 'Fluent' },
            ],
            skills: ['React', 'Node.js'],
            socialLinks: {},
            showEmail: false,
            shareProgress: true,
            experience: [],
            education: [],
            badges: [
              { key: 'course_finisher', title: 'Course finisher', subtitle: 'COMPLETED' },
              { key: 'certified', title: 'Certified', subtitle: 'VERIFIED' },
            ],
            stats: { coursesCompleted: 1, lessonsCompleted: 1, dayStreak: 1 },
            learning: [],
            competencySkills: null,
            certificates: [],
          },
        },
      },
    });

    renderWithRouter(<ProfilePage />);

    expect(await screen.findByRole('heading', { name: 'Rishab Singh' })).toBeInTheDocument();

    const heroSection = screen.getByRole('region', { name: /profile overview/i });
    expect(heroSection.className).toContain('px-4');
    expect(heroSection.className).toContain('sm:px-6');

    const statsList = heroSection.querySelector('dl');
    expect(statsList).not.toBeNull();
    expect(statsList.className).toContain('grid');
    expect(statsList.className).not.toContain('flex-wrap');

    expect(screen.getByText('Courses completed')).toBeInTheDocument();
    expect(screen.getByText('Lessons completed')).toBeInTheDocument();
    expect(screen.getByText('Day streak')).toBeInTheDocument();

    const tabNav = screen.getByRole('navigation', { name: /profile sections/i });
    expect(tabNav.className).toContain('overflow-x-auto');
  });
});
