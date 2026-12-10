import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ROLES } from '@capacity-connect/shared';
import { NAV_ITEMS_BY_ROLE } from '@/config/navigation.js';
import { ExploreCoursesPage } from '../ExploreCoursesPage.jsx';
import { MyCoursesPage } from '../MyCoursesPage.jsx';
import { apiClient } from '@/lib/api-client.js';
import * as AuthContextModule from '@/context/AuthContext.jsx';

vi.mock('@/lib/api-client.js', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

function renderWithQuery(ui) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Trainee Skill Gap Section, Navigation Cleanup & Unified Streak', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: {
        id: 't1',
        firstName: 'Rishab',
        lastName: 'Singh',
        email: 'rishab@example.com',
        role: ROLES.TRAINEE,
      },
      logout: vi.fn(),
    });
  });

  it('removes Course Catalog and My Learning from trainee navigation config', () => {
    const labels = NAV_ITEMS_BY_ROLE[ROLES.TRAINEE].map((item) => item.label);
    expect(labels).not.toContain('Course Catalog');
    expect(labels).not.toContain('My Learning');
    expect(labels).toContain('Explore Courses');
    expect(labels).toContain('Overview');
    expect(labels).toContain('My Courses');
  });

  it('renders Skill Gap section on ExploreCoursesPage and displays AI-matched Capacity Connect courses', async () => {
    const user = userEvent.setup();
    apiClient.get.mockImplementation(async (url) => {
      if (url === '/trainee/overview-meta') {
        return { data: { success: true, data: { streakDays: 3 } } };
      }
      if (url.startsWith('/courses')) {
        return { data: { success: true, data: { courses: [] } } };
      }
      return { data: { success: true, data: {} } };
    });

    apiClient.post.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          identifiedSkills: ['React', 'JavaScript'],
          skillGaps: ['Python', 'Agentic AI'],
          recommendedCourses: [
            {
              id: 'c1',
              slug: 'agentic-ai-python',
              title: 'Full Stack Generative and Agentic AI with Python',
              category: 'Artificial Intelligence',
              matchReason: 'Covers missing Python and Agentic AI skills',
            },
          ],
        },
      },
    });

    renderWithQuery(<ExploreCoursesPage />);

    expect(await screen.findByRole('heading', { name: /skill gap/i })).toBeInTheDocument();

    const resumeFile = new File(['React JavaScript developer'], 'resume.txt', {
      type: 'text/plain',
    });
    await user.upload(screen.getByLabelText(/upload resume/i), resumeFile);
    await user.type(screen.getByLabelText(/current tech stack/i), 'React, JavaScript');
    await user.selectOptions(screen.getByLabelText(/target role/i), 'AI / Agentic AI');
    await user.click(screen.getByRole('button', { name: /analyze skill gap/i }));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        '/trainee/skill-gap/analyze',
        expect.any(FormData),
        expect.objectContaining({
          headers: { 'Content-Type': 'multipart/form-data' },
        })
      );
    });

    expect(await screen.findByText('Agentic AI')).toBeInTheDocument();
    const courseLink = screen.getByRole('link', {
      name: /full stack generative and agentic ai with python/i,
    });
    expect(courseLink).toHaveAttribute('href', '/trainee/courses/agentic-ai-python');
  });

  it('displays the same live streakDays on ExploreCoursesPage and MyCoursesPage', async () => {
    apiClient.get.mockImplementation(async (url) => {
      if (url === '/trainee/overview-meta') {
        return { data: { success: true, data: { streakDays: 3 } } };
      }
      if (url === '/enrollments/me') {
        return { data: { success: true, data: { enrollments: [] } } };
      }
      if (url.startsWith('/courses')) {
        return { data: { success: true, data: { courses: [] } } };
      }
      return { data: { success: true, data: {} } };
    });

    const { unmount } = renderWithQuery(<ExploreCoursesPage />);
    await waitFor(() => {
      expect(screen.getByLabelText(/3 day streak/i)).toBeInTheDocument();
    });
    unmount();

    renderWithQuery(<MyCoursesPage />);
    await waitFor(() => {
      expect(screen.getByLabelText(/3 day streak/i)).toBeInTheDocument();
    });
  });
});
