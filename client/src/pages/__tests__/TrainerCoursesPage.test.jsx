import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { COURSE_STATUS, ROLES } from '@capacity-connect/shared';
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
        passingScore: 80,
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

  it('supports AI description generation, attached resource display, bulk/CSV question import, and 80% pass threshold', async () => {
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
                  title: 'Cloud Security Essentials',
                  description: 'Initial notes',
                  category: 'Cloud',
                  difficulty: 'intermediate',
                  duration: 8,
                  status: 'draft',
                },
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
              resources: [{ id: 'res-1', title: 'Security Checklist', type: 'link', url: 'https://example.com/checklist' }],
            },
          },
        };
      }
      return { data: { success: true, data: { assessments: [] } } };
    });

    apiClient.post.mockImplementation(async (url) => {
      if (url === '/courses/generate-description') {
        return {
          data: {
            success: true,
            data: {
              generatedDescription: 'AI generated overview for Cloud Security Essentials.',
              aboutPoints: [{ title: 'Zero Trust', description: 'Apply zero trust controls.' }],
            },
          },
        };
      }
      return { data: { success: true, data: {} } };
    });

    renderPage(<TrainerCoursesPage />);
    await user.click(await screen.findByRole('button', { name: /edit/i }));

    // AI Generate Description
    await user.click(screen.getByRole('button', { name: /ai generate description/i }));
    await waitFor(() =>
      expect(apiClient.post).toHaveBeenCalledWith(
        '/courses/generate-description',
        expect.objectContaining({ title: 'Cloud Security Essentials' })
      )
    );
    expect(screen.getByLabelText(/^description$/i)).toHaveValue(
      'AI generated overview for Cloud Security Essentials.'
    );

    // Modules & Lessons -> Attach Resource shows existing resources
    await user.click(screen.getByRole('tab', { name: 'Modules & Lessons' }));
    await user.click(screen.getByRole('button', { name: /attach resource/i }));
    expect(await screen.findByText('Security Checklist')).toBeInTheDocument();

    // Assessments -> 80% pass threshold & Bulk paste import
    await user.click(screen.getByRole('button', { name: /assessments/i }));
    expect(screen.getByText(/minimum passing score: 80%/i)).toBeInTheDocument();

    const bulkBox = screen.getByLabelText(/bulk paste questions/i);
    await user.type(
      bulkBox,
      '1. Which port does HTTPS use?\nA) 80\nB) 443\nC) 22\nD) 25\nAnswer: B'
    );
    await user.click(screen.getByRole('button', { name: /import pasted questions/i }));
    expect(screen.getByDisplayValue('Which port does HTTPS use?')).toBeInTheDocument();
  });

  it('shows helpful guidance instead of blank screens on Modules & Lessons and Settings while creating a new course', async () => {
    const user = userEvent.setup();
    apiClient.get.mockResolvedValue({
      data: { success: true, data: { courses: [] } },
    });

    renderPage(<TrainerCoursesPage />);
    await user.click(await screen.findByRole('button', { name: /create course/i }));

    await user.click(screen.getByRole('tab', { name: 'Modules & Lessons' }));
    expect(screen.getByText(/create the course in details first/i)).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Settings' }));
    expect(screen.getByText(/create the course in details first/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /go to details/i }));
    expect(screen.getByLabelText(/course title/i)).toBeInTheDocument();
  });

  it('supports adding 3+ modules during Create Course and preserving/adding modules when editing', async () => {
    const user = userEvent.setup();
    apiClient.get.mockResolvedValue({
      data: { success: true, data: { courses: [] } },
    });
    apiClient.post.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          course: {
            id: 'c-multi',
            title: 'Kubernetes Deep Dive',
            category: 'Cloud',
            difficulty: 'intermediate',
            duration: 12,
            description: 'Full multi-module curriculum.',
            phases: [
              {
                id: 'ph-1',
                title: 'Core Curriculum',
                modules: [
                  { id: 'm1', title: 'Module 01', lectures: [] },
                  { id: 'm2', title: 'Module 02', lectures: [] },
                  { id: 'm3', title: 'Module 03', lectures: [] },
                ],
              },
            ],
          },
        },
      },
    });

    renderPage(<TrainerCoursesPage />);
    await user.click(await screen.findByRole('button', { name: /create course/i }));

    await user.type(screen.getByLabelText(/course title/i), 'Kubernetes Deep Dive');
    await user.type(screen.getByLabelText(/category/i), 'Cloud');
    await user.type(screen.getByLabelText(/^description$/i), 'Full multi-module curriculum.');

    // Add 3 initial modules right inside Create Course
    const addModBtn = screen.getByRole('button', { name: /add module/i });
    await user.click(addModBtn);
    await user.click(addModBtn);
    await user.click(addModBtn);

    expect(screen.getByDisplayValue('Module 01')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Module 02')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Module 03')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^create course$/i }));

    await waitFor(() =>
      expect(apiClient.post).toHaveBeenCalledWith(
        '/courses',
        expect.objectContaining({
          title: 'Kubernetes Deep Dive',
          phases: expect.arrayContaining([
            expect.objectContaining({
              modules: expect.arrayContaining([
                expect.objectContaining({ title: 'Module 01' }),
                expect.objectContaining({ title: 'Module 02' }),
                expect.objectContaining({ title: 'Module 03' }),
              ]),
            }),
          ]),
        })
      )
    );
  });

  it('scopes trainer courses query by user id (no cross-trainer leakage) and edits existing lecture title & video URL', async () => {
    const user = userEvent.setup();
    const sharedQueryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    const authSpy = vi.spyOn(AuthContextModule, 'useAuth');
    authSpy.mockReturnValue({
      user: { id: 'trainer-hitesh', firstName: 'Hitesh', lastName: 'Choudhary', role: ROLES.TRAINER },
      status: 'authenticated',
      logout: vi.fn(),
    });

    apiClient.get.mockImplementation(async (url) => {
      if (url === '/courses/mine') {
        const currentUser = AuthContextModule.useAuth().user;
        if (currentUser?.id === 'trainer-harry') {
          return {
            data: {
              success: true,
              data: {
                courses: [
                  {
                    id: 'c-harry',
                    title: 'Harry Python Bootcamp',
                    category: 'Python',
                    status: COURSE_STATUS.PUBLISHED,
                    phases: [
                      {
                        id: 'ph-1',
                        title: 'Core Curriculum',
                        modules: [
                          {
                            id: 'mod-1',
                            title: 'Module 01',
                            lectures: [
                              {
                                id: 'lec-1',
                                title: 'Intro Video',
                                type: 'video',
                                videoUrl: 'https://cdn.example.com/old.mp4',
                                durationSeconds: 300,
                              },
                            ],
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            },
          };
        }
        return {
          data: {
            success: true,
            data: {
              courses: [
                {
                  id: 'c-hitesh',
                  title: 'Hitesh AI Mastery',
                  category: 'Artificial Intelligence',
                  status: COURSE_STATUS.PUBLISHED,
                  phases: [],
                },
              ],
            },
          },
        };
      }
      return { data: { success: true, data: { resources: [], assessments: [], livestream: null } } };
    });

    const { rerender } = render(
      <QueryClientProvider client={sharedQueryClient}>
        <MemoryRouter>
          <TrainerCoursesPage />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(await screen.findByText('Hitesh AI Mastery')).toBeInTheDocument();

    // Switch signed-in trainer to Harry Singh in the same QueryClient
    authSpy.mockReturnValue({
      user: { id: 'trainer-harry', firstName: 'Harry', lastName: 'Singh', role: ROLES.TRAINER },
      status: 'authenticated',
      logout: vi.fn(),
    });
    rerender(
      <QueryClientProvider client={sharedQueryClient}>
        <MemoryRouter>
          <TrainerCoursesPage />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(await screen.findByText('Harry Python Bootcamp')).toBeInTheDocument();
    expect(screen.queryByText('Hitesh AI Mastery')).not.toBeInTheDocument();

    // Edit existing lecture title & video URL and save modules
    apiClient.patch.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          course: {
            id: 'c-harry',
            title: 'Harry Python Bootcamp',
            phases: [
              {
                id: 'ph-1',
                title: 'Core Curriculum',
                modules: [
                  {
                    id: 'mod-1',
                    title: 'Module 01',
                    lectures: [
                      {
                        id: 'lec-1',
                        title: 'Updated Intro Video',
                        type: 'video',
                        videoUrl: 'https://cdn.example.com/updated.mp4',
                        durationSeconds: 600,
                      },
                    ],
                  },
                ],
              },
            ],
          },
        },
      },
    });

    await user.click(screen.getByRole('button', { name: /edit/i }));
    await user.click(screen.getByRole('tab', { name: 'Modules & Lessons' }));

    await user.click(screen.getByRole('button', { name: /edit lesson intro video/i }));
    const titleInput = screen.getByLabelText(/edit lesson title/i);
    await user.clear(titleInput);
    await user.type(titleInput, 'Updated Intro Video');
    const urlInput = screen.getByLabelText(/edit video url/i);
    await user.clear(urlInput);
    await user.type(urlInput, 'https://cdn.example.com/updated.mp4');
    await user.click(screen.getByRole('button', { name: /update lesson/i }));
    await user.click(screen.getByRole('button', { name: /save modules/i }));

    await waitFor(() =>
      expect(apiClient.patch).toHaveBeenCalledWith(
        '/courses/c-harry',
        expect.objectContaining({
          phases: [
            expect.objectContaining({
              modules: [
                expect.objectContaining({
                  lectures: [
                    expect.objectContaining({
                      id: 'lec-1',
                      title: 'Updated Intro Video',
                      videoUrl: 'https://cdn.example.com/updated.mp4',
                    }),
                  ],
                }),
              ],
            }),
          ],
        })
      )
    );
  });
});
