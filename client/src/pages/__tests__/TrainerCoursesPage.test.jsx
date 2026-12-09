import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ROLES } from '@shared/constants/roles';
import { TrainerCoursesPage } from '../TrainerCoursesPage.jsx';
import { apiClient } from '@/lib/api-client.js';
import * as AuthContextModule from '@/context/AuthContext.jsx';

vi.mock('@/lib/api-client.js', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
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

describe('TrainerCoursesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: {
        id: 'tr1',
        firstName: 'Vikram',
        lastName: 'Sen',
        email: 'vikram@example.com',
        role: ROLES.TRAINER,
        status: 'active',
      },
      status: 'authenticated',
      logout: vi.fn(),
      logoutAll: vi.fn(),
    });
  });

  it('lists trainer courses and creates a new course via Course Editor Details tab', async () => {
    const user = userEvent.setup();
    apiClient.get.mockResolvedValue({
      data: {
        success: true,
        data: {
          courses: [
            {
              id: 'c1',
              title: 'Existing Course',
              description: 'Course description here.',
              category: 'Safety',
              difficulty: 'beginner',
              status: 'draft',
              lessons: [],
            },
          ],
          meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
        },
      },
    });
    apiClient.post.mockResolvedValueOnce({
      data: { success: true, data: { course: { id: 'c2', title: 'New Safety Course' } } },
    });

    renderPage(<TrainerCoursesPage />);

    expect(await screen.findByText('Existing Course')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /create course/i }));
    await user.type(screen.getByLabelText(/course title/i), 'New Safety Course');
    await user.type(screen.getByLabelText(/category/i), 'Safety');
    await user.type(
      screen.getByLabelText(/description/i),
      'Comprehensive safety module for new hires.'
    );
    await user.click(screen.getByRole('button', { name: /create course/i }));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        '/courses',
        expect.objectContaining({
          title: 'New Safety Course',
          category: 'Safety',
        })
      );
    });
  });

  it('opens Course Editor Modules & Lessons tab and saves an assessment', async () => {
    const user = userEvent.setup();
    apiClient.get.mockResolvedValue({
      data: {
        success: true,
        data: {
          courses: [
            {
              id: 'c1',
              title: 'Existing Course',
              description: 'Course description here.',
              category: 'Safety',
              difficulty: 'beginner',
              status: 'draft',
              lessons: [],
            },
          ],
          meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
        },
      },
    });
    apiClient.post.mockResolvedValueOnce({
      data: { success: true, data: { assessment: { id: 'a1', title: 'Safety Quiz' } } },
    });

    renderPage(<TrainerCoursesPage />);
    expect(await screen.findByText('Existing Course')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^edit$/i }));
    await user.click(screen.getByRole('tab', { name: 'Modules & Lessons' }));
    await user.click(screen.getByRole('button', { name: /^assessments$/i }));

    await user.type(screen.getByLabelText(/assessment title/i), 'Safety Quiz');
    await user.type(screen.getByLabelText('Question 1'), 'Which PPE protects your head?');
    await user.type(screen.getByLabelText('Option 1 (Correct)'), 'Hard hat');
    await user.type(screen.getByLabelText('Option 2'), 'Sandals');
    await user.type(screen.getByLabelText('Option 3'), 'Gloves');
    await user.type(screen.getByLabelText('Option 4'), 'Boots');

    await user.click(screen.getByRole('button', { name: /save assessment/i }));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith('/courses/c1/assessments', {
        title: 'Safety Quiz',
        passingScore: 70,
        questions: [
          {
            prompt: 'Which PPE protects your head?',
            options: ['Hard hat', 'Sandals', 'Gloves', 'Boots'],
            correctOptionIndex: 0,
          },
        ],
      });
    });
  });

  it('attaches a recorded lecture and configures a course livestream session in Course Editor', async () => {
    const user = userEvent.setup();
    apiClient.get.mockResolvedValue({
      data: {
        success: true,
        data: {
          courses: [
            {
              id: 'c1',
              title: 'Existing Course',
              description: 'Course description here.',
              category: 'Safety',
              difficulty: 'beginner',
              status: 'published',
              lessons: [],
            },
          ],
          meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
        },
      },
    });
    apiClient.post.mockResolvedValueOnce({
      data: { success: true, data: { lecture: { _id: 'l1', title: 'Fire Drill' } } },
    });
    apiClient.put.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          livestream: {
            title: 'Weekly Live Q&A',
            embedUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
            meetUrl: 'https://meet.google.com/abc-defg-hij',
            status: 'live',
          },
        },
      },
    });

    renderPage(<TrainerCoursesPage />);
    expect(await screen.findByText('Existing Course')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^edit$/i }));
    await user.click(screen.getByRole('tab', { name: 'Modules & Lessons' }));

    // Attach recorded lecture
    await user.click(screen.getByRole('button', { name: /recorded lectures & comments/i }));
    await user.type(screen.getByLabelText(/lecture title/i), 'Fire Drill');
    await user.type(screen.getByLabelText(/video url/i), 'https://youtu.be/dQw4w9WgXcQ');
    await user.click(screen.getByRole('button', { name: /add recorded lecture/i }));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        '/courses/c1/lectures',
        expect.objectContaining({
          title: 'Fire Drill',
          videoUrl: 'https://youtu.be/dQw4w9WgXcQ',
        })
      );
    });

    // Configure livestream
    await user.click(screen.getByRole('button', { name: /livestream & chat/i }));
    await user.type(screen.getByLabelText(/session title/i), 'Weekly Live Q&A');
    await user.type(
      screen.getByLabelText(/youtube url/i),
      'https://www.youtube.com/live/dQw4w9WgXcQ'
    );
    await user.type(
      screen.getByLabelText(/google meet url/i),
      'https://meet.google.com/abc-defg-hij'
    );
    await user.selectOptions(screen.getByLabelText(/status/i), 'live');
    await user.click(screen.getByRole('button', { name: /save livestream/i }));

    await waitFor(() => {
      expect(apiClient.put).toHaveBeenCalledWith('/courses/c1/livestream', {
        title: 'Weekly Live Q&A',
        youtubeUrl: 'https://www.youtube.com/live/dQw4w9WgXcQ',
        meetUrl: 'https://meet.google.com/abc-defg-hij',
        status: 'live',
      });
    });
  });
});
