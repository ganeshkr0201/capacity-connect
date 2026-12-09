import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ROLES } from '@shared/constants/roles';
import { CoursePlayerPage } from '../CoursePlayerPage.jsx';
import { apiClient } from '@/lib/api-client.js';
import * as AuthContextModule from '@/context/AuthContext.jsx';

vi.mock('@/lib/api-client.js', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
}));

vi.mock('@/components/video/CachedVideoPlayer.jsx', () => ({
  CachedVideoPlayer: ({ title }) => <div data-testid="mock-video">{title}</div>,
}));

vi.mock('socket.io-client', () => ({
  io: vi.fn(() => ({
    connected: false,
    on: vi.fn(),
    off: vi.fn(),
    emit: vi.fn(),
    disconnect: vi.fn(),
  })),
}));

function renderRoute(initialEntry = '/app/courses/c1') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/app/courses/:id" element={<CoursePlayerPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('CoursePlayerPage (Resources & Assessment Runner)', () => {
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
      getAccessToken: () => 'jwt-token',
      logout: vi.fn(),
      logoutAll: vi.fn(),
    });
  });

  it('displays course resources and grades an assessment submission', async () => {
    const user = userEvent.setup();
    apiClient.get.mockImplementation(async (url) => {
      if (url === '/courses/c1') {
        return {
          data: {
            success: true,
            data: {
              course: {
                id: 'c1',
                title: 'Safety 101',
                description: 'Core safety course.',
                lessons: [{ _id: 'l1', title: 'Lesson 1', videoFileName: 'sample.mp4' }],
              },
            },
          },
        };
      }
      if (url === '/enrollments/me') {
        return {
          data: {
            success: true,
            data: {
              enrollments: [
                { id: 'e1', courseId: 'c1', status: 'in_progress', progressPercent: 0, completedLessons: [] },
              ],
            },
          },
        };
      }
      if (url === '/courses/c1/resources') {
        return {
          data: {
            success: true,
            data: {
              resources: [
                { id: 'r1', title: 'Safety Handbook', type: 'link', url: 'https://example.org/doc' },
              ],
            },
          },
        };
      }
      if (url === '/courses/c1/assessments') {
        return {
          data: {
            success: true,
            data: {
              assessments: [
                {
                  id: 'a1',
                  title: 'Module 1 Quiz',
                  passingScore: 70,
                  questions: [
                    { id: 'q1', prompt: 'Required gear?', options: ['Helmet', 'None'] },
                  ],
                },
              ],
            },
          },
        };
      }
      return { data: { success: true, data: { attempts: [] } } };
    });

    apiClient.post.mockResolvedValueOnce({
      data: {
        success: true,
        data: { score: 100, passed: true, breakdown: [{ questionId: 'q1', isCorrect: true }] },
      },
    });

    renderRoute();

    expect(await screen.findByText('Safety Handbook')).toBeInTheDocument();
    expect(await screen.findByText('Module 1 Quiz')).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Helmet' }));
    await user.click(screen.getByRole('button', { name: /submit assessment/i }));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith('/assessments/a1/submit', {
        answers: [{ questionId: 'q1', selectedOptionIndex: 0 }],
      });
    });

    expect(await screen.findByText(/100% · passed/i)).toBeInTheDocument();
  });

  it('renders recorded YouTube lecture iframe, lecture comments, and in-portal livestream with live chat', async () => {
    apiClient.get.mockImplementation(async (url) => {
      if (url === '/courses/c1') {
        return {
          data: {
            success: true,
            data: {
              course: {
                id: 'c1',
                title: 'Live Safety 101',
                description: 'Recorded and live training.',
                lessons: [
                  {
                    _id: 'l1',
                    title: 'Unlisted Recorded Lecture',
                    videoUrl: 'https://youtu.be/dQw4w9WgXcQ',
                  },
                ],
                livestream: {
                  title: 'Live Safety Stream',
                  embedUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
                  youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
                  meetUrl: 'https://meet.google.com/abc-defg-hij',
                  status: 'live',
                },
              },
            },
          },
        };
      }
      if (url === '/courses/c1/lectures/l1/comments') {
        return {
          data: {
            success: true,
            data: {
              comments: [
                {
                  id: 'cm1',
                  authorName: 'Vikram Sen',
                  authorRole: ROLES.TRAINER,
                  body: 'Drop your questions here!',
                  createdAt: new Date().toISOString(),
                },
              ],
            },
          },
        };
      }
      if (url === '/courses/c1/chat') {
        return {
          data: {
            success: true,
            data: {
              messages: [
                {
                  id: 'ch1',
                  authorName: 'Vikram Sen',
                  authorRole: ROLES.TRAINER,
                  body: 'Welcome to the live session!',
                  createdAt: new Date().toISOString(),
                },
              ],
            },
          },
        };
      }
      if (url === '/enrollments/me') {
        return {
          data: {
            success: true,
            data: {
              enrollments: [
                { id: 'e1', courseId: 'c1', status: 'in_progress', progressPercent: 0, completedLessons: [] },
              ],
            },
          },
        };
      }
      return { data: { success: true, data: { resources: [], assessments: [], attempts: [] } } };
    });

    renderRoute();

    const lectureFrame = await screen.findByTitle('Unlisted Recorded Lecture');
    expect(lectureFrame.tagName).toBe('IFRAME');
    expect(lectureFrame).toHaveAttribute('src', 'https://www.youtube.com/embed/dQw4w9WgXcQ');

    expect(await screen.findByText('Drop your questions here!')).toBeInTheDocument();

    const liveFrame = await screen.findByTitle('Live Safety Stream');
    expect(liveFrame.tagName).toBe('IFRAME');
    expect(await screen.findByText('Welcome to the live session!')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /join google meet/i })).toHaveAttribute(
      'target',
      '_blank'
    );
  });
});
