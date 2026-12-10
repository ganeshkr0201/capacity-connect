import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { ROLES } from '@shared/constants/roles';
import { apiClient } from '@/lib/api-client.js';
import * as AuthContextModule from '@/context/AuthContext.jsx';
import { TraineeLearnPage } from '../TraineeLearnPage.jsx';

vi.mock('@/lib/api-client.js', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
  },
}));

function renderLearnRoute(initialEntry = '/trainee/learn/c1/lessons/lec-1') {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/trainee/learn/:courseId/lessons/:lessonId" element={<TraineeLearnPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Step 2: TraineeLearnPage (Course Player & Video Lesson)', () => {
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
      getAccessToken: () => 'jwt-token',
      logout: vi.fn(),
    });
  });

  it('renders header, collapsible module sidebar, Course Progress strip, video player controls, Attachment/Notes/Rating tabs, and Support pill', async () => {
    const user = userEvent.setup();
    apiClient.get.mockImplementation(async (url) => {
      if (url === '/trainee/learn/c1/state') {
        return {
          data: {
            success: true,
            data: {
              course: {
                id: 'c1',
                slug: 'safety-course',
                title: 'Workplace Safety',
                phases: [
                  {
                    id: 'ph1',
                    title: 'Phase 1',
                    modules: [
                      {
                        id: 'm1',
                        title: 'Module 01',
                        subtitle: 'Recordings, Assignments',
                        lectures: [
                          {
                            id: 'lec-1',
                            title: 'Intro Video',
                            type: 'video',
                            durationSeconds: 300,
                            attachments: [
                              { id: 'att-1', title: 'Safety Checklist.pdf', url: 'https://example.org/check.pdf' },
                            ],
                          },
                          {
                            id: 'lec-2',
                            title: 'Hazard Quiz',
                            type: 'assignment',
                            dueDate: '25 Dec 2026',
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
              enrollment: { id: 'e1', progressPercent: 50, completedLessons: ['lec-1'] },
              progressByLesson: {
                'lec-1': { positionSeconds: 30, completed: true },
              },
            },
          },
        };
      }
      if (url === '/trainee/learn/c1/lessons/lec-1/notes') {
        return { data: { success: true, data: { note: { content: 'Initial note' } } } };
      }
      if (url === '/trainee/learn/c1/lessons/lec-1/rating') {
        return { data: { success: true, data: { rating: null } } };
      }
      return { data: { success: true, data: {} } };
    });

    apiClient.put.mockResolvedValue({ data: { success: true, data: {} } });

    renderLearnRoute();

    expect(await screen.findByText('Workplace Safety')).toBeInTheDocument();
    expect(screen.getByText('Module 01')).toBeInTheDocument();
    expect(screen.getByText('Recordings, Assignments')).toBeInTheDocument();
    expect(screen.getByText('Course Progress')).toBeInTheDocument();
    expect(
      screen.getByText('You are on track to unlock your certificate')
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /view details/i })).toHaveAttribute(
      'href',
      '/trainee/courses/safety-course'
    );

    expect(screen.getByText('Lecture : Intro Video')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^play$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /back 10s/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /forward 10s/i })).toBeInTheDocument();

    // Attachment tab
    expect(screen.getByText('Safety Checklist.pdf')).toBeInTheDocument();

    // Notes tab
    await user.click(screen.getByRole('tab', { name: 'Notes' }));
    const notesBox = await screen.findByLabelText(/private notes/i);
    expect(notesBox).toHaveValue('Initial note');
    await user.type(notesBox, ' + updated');
    await waitFor(
      () => {
        expect(apiClient.put).toHaveBeenCalledWith('/trainee/learn/c1/lessons/lec-1/notes', {
          content: 'Initial note + updated',
        });
      },
      { timeout: 2000 }
    );

    // Rating tab
    await user.click(screen.getByRole('tab', { name: 'Rating' }));
    expect(screen.getByText('Rate your trainer')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /5 stars/i }));
    await user.click(screen.getByRole('button', { name: /save rating/i }));
    await waitFor(() => {
      expect(apiClient.put).toHaveBeenCalledWith('/trainee/learn/c1/lessons/lec-1/rating', {
        rating: 5,
        comment: '',
      });
    });

    // Floating Support pill
    expect(screen.getByRole('link', { name: /^support$/i })).toHaveAttribute(
      'href',
      '/trainee/support'
    );
  });

  it('renders Assignment lesson with Question Paper, Answer Sheet upload validation, and Result & Analysis', async () => {
    const user = userEvent.setup();
    apiClient.get.mockImplementation(async (url) => {
      if (url === '/trainee/learn/c1/state') {
        return {
          data: {
            success: true,
            data: {
              course: {
                id: 'c1',
                slug: 'safety-course',
                title: 'Workplace Safety',
                phases: [
                  {
                    id: 'ph1',
                    title: 'Phase 1',
                    modules: [
                      {
                        id: 'm1',
                        title: 'Module 01',
                        subtitle: 'Recordings, Assignments',
                        lectures: [
                          {
                            id: 'asg-1',
                            title: 'Hazard Quiz',
                            type: 'assignment',
                            maxPoints: 50,
                            maxAttempts: 2,
                            dueDate: '25 Dec 2026',
                            instructions: 'Upload your hazard matrix sheet.',
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
              enrollment: { id: 'e1', progressPercent: 0, completedLessons: [] },
              progressByLesson: {},
            },
          },
        };
      }
      if (url === '/trainee/learn/c1/lessons/asg-1/submissions') {
        return {
          data: {
            success: true,
            data: {
              submissions: [],
              attemptsLeft: 2,
              maxAttempts: 2,
              maxPoints: 50,
            },
          },
        };
      }
      return { data: { success: true, data: {} } };
    });

    apiClient.post.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          submission: { id: 'sub-1', status: 'awaiting_review', fileName: 'sheet.pdf' },
          attemptsLeft: 1,
        },
      },
    });

    renderLearnRoute('/trainee/learn/c1/lessons/asg-1');

    expect(await screen.findByText('Assignment : Hazard Quiz')).toBeInTheDocument();
    expect(screen.getByText('50 pts')).toBeInTheDocument();
    expect(screen.getByText('2 attempts left')).toBeInTheDocument();
    expect(screen.getByText('Go through the instructions before submitting.')).toBeInTheDocument();

    expect(screen.getByText('Question Paper')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^view$/i })).toBeInTheDocument();

    expect(screen.getByText('Answer Sheet')).toBeInTheDocument();
    expect(screen.getByText('This counts towards your course progress')).toBeInTheDocument();

    const submitBtn = screen.getByRole('button', { name: /^submit$/i });
    expect(submitBtn).toBeDisabled();

    expect(screen.getByText('Result & Analysis')).toBeInTheDocument();
    expect(await screen.findByText('Not submitted')).toBeInTheDocument();

    const fileInput = screen.getByLabelText(/choose file to upload/i);
    const pdfFile = new File(['%PDF-1.4'], 'sheet.pdf', { type: 'application/pdf' });
    await user.upload(fileInput, pdfFile);

    expect(submitBtn).toBeEnabled();
    await user.click(submitBtn);

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        '/trainee/learn/c1/lessons/asg-1/submissions',
        expect.any(FormData),
        expect.objectContaining({
          headers: { 'Content-Type': 'multipart/form-data' },
        })
      );
    });
  });

  it('shows course assessments below modules and displays issued certificate when >= 80% passed and lessons completed', async () => {
    apiClient.get.mockImplementation(async (url) => {
      if (url === '/trainee/learn/c1/state') {
        return {
          data: {
            success: true,
            data: {
              course: {
                id: 'c1',
                title: 'Production Kubernetes',
                phases: [
                  {
                    id: 'ph-1',
                    title: 'Core',
                    modules: [
                      {
                        id: 'm-1',
                        title: 'Module 01',
                        lectures: [{ id: 'lec-1', title: 'Pods Intro', durationSeconds: 120 }],
                      },
                    ],
                  },
                ],
              },
              enrollment: { id: 'enr-1', progressPercent: 100, completedLessons: ['lec-1'] },
              progressByLesson: { 'lec-1': { completed: true } },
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
                  id: 'a-1',
                  title: 'Final Competency Quiz',
                  passingScore: 80,
                  questions: [
                    { id: 'q-1', prompt: 'What is a Pod?', options: ['Unit', 'Node'] },
                  ],
                },
              ],
            },
          },
        };
      }
      if (url === '/trainee/certificates/c1/status') {
        return {
          data: {
            success: true,
            data: {
              status: {
                eligible: true,
                allLessonsCompleted: true,
                bestScore: 100,
                requiredScore: 80,
                certificate: {
                  id: 'cert-1',
                  certificateCode: 'CC-2026-ABCD1234',
                  traineeName: 'Asha Rao',
                  courseTitle: 'Production Kubernetes',
                  trainerName: 'Ananya Bose',
                  trainerSignature: 'Ananya Bose (Lead Instructor)',
                  scorePercentage: 100,
                  issuedAt: '2026-12-07T10:00:00.000Z',
                },
              },
            },
          },
        };
      }
      return { data: { success: true, data: {} } };
    });

    apiClient.post.mockResolvedValueOnce({
      data: {
        success: true,
        data: { score: 100, passed: true, passingScore: 80 },
      },
    });

    renderLearnRoute('/trainee/learn/c1/lessons/lec-1');

    expect(await screen.findByText('Course Assessments')).toBeInTheDocument();
    expect(screen.getByText('Final Competency Quiz')).toBeInTheDocument();
    expect(screen.getByText(/80% pass mark/i)).toBeInTheDocument();

    // Unlocked link navigates to dedicated exam page
    const examLink = screen.getByRole('link', { name: /open final exam/i });
    expect(examLink).toHaveAttribute('href', '/trainee/courses/c1/exam');

    // Certificate section links to dedicated certificate page instead of rendering inline
    expect(screen.getByText(/Certificate unlocked \(100%\)/i)).toBeInTheDocument();
    expect(screen.getByText(/CC-2026-ABCD1234/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /download certificate pdf/i })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /view & download certificate/i })).toHaveAttribute(
      'href',
      '/trainee/courses/c1/certificate'
    );
  });

  it('allows manual completion on native video, sends completed: true, and unlocks Final Exam immediately', async () => {
    const user = userEvent.setup();
    let isCompleted = false;

    apiClient.get.mockImplementation(async (url) => {
      if (url === '/trainee/learn/c1/state') {
        return {
          data: {
            success: true,
            data: {
              course: {
                id: 'c1',
                title: 'AI Engineering',
                phases: [
                  {
                    id: 'ph-1',
                    title: 'Core',
                    modules: [
                      {
                        id: 'm-1',
                        title: 'Module 01',
                        lectures: [{ id: 'lec-1', title: 'Intro Video', durationSeconds: 300 }],
                      },
                    ],
                  },
                ],
              },
              enrollment: {
                id: 'enr-1',
                progressPercent: isCompleted ? 100 : 0,
                completedLessons: isCompleted ? ['lec-1'] : [],
              },
              progressByLesson: isCompleted ? { 'lec-1': { completed: true } } : {},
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
                { id: 'a-1', title: 'Course Final Exam', passingScore: 80, questions: [] },
              ],
              courseCompletion: {
                allLessonsCompleted: isCompleted,
                lessonsCompleted: isCompleted ? 1 : 0,
                totalLessons: 1,
              },
            },
          },
        };
      }
      if (url === '/trainee/certificates/c1/status') {
        return {
          data: {
            success: true,
            data: {
              status: {
                eligible: false,
                allLessonsCompleted: isCompleted,
                lessonsCompleted: isCompleted ? 1 : 0,
                totalLessons: 1,
              },
            },
          },
        };
      }
      return { data: { success: true, data: {} } };
    });

    apiClient.patch.mockImplementation(async () => {
      isCompleted = true;
      return {
        data: {
          success: true,
          data: {
            progress: { completed: true },
            enrollment: { id: 'enr-1', progressPercent: 100, completedLessons: ['lec-1'] },
            completedLessonIds: ['lec-1'],
            completedCount: 1,
            totalLessons: 1,
            isExamUnlocked: true,
          },
        },
      };
    });

    renderLearnRoute('/trainee/learn/c1/lessons/lec-1');

    expect(await screen.findByText(/0 of 1 lessons completed/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /exam locked/i })).toBeDisabled();

    const markBtn = screen.getByRole('button', { name: /mark lecture watched/i });
    await user.click(markBtn);

    await waitFor(() => {
      expect(apiClient.patch).toHaveBeenCalledWith(
        '/trainee/learn/c1/lessons/lec-1/progress',
        expect.objectContaining({ completed: true })
      );
    });

    expect(await screen.findByRole('link', { name: /open final exam/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /exam locked/i })).not.toBeInTheDocument();
  });

  it('renders scrollable multi-lesson module list and Next button that advances to the next sequential lesson', async () => {
    const user = userEvent.setup();
    apiClient.get.mockImplementation(async (url) => {
      if (url === '/trainee/learn/c1/state') {
        return {
          data: {
            success: true,
            data: {
              course: {
                id: 'c1',
                title: 'JS Mastery',
                phases: [
                  {
                    id: 'ph-1',
                    title: 'Core',
                    modules: [
                      {
                        id: 'm-1',
                        title: 'Module 01',
                        lectures: [
                          { id: 'lec-1', title: 'Lesson One', durationSeconds: 120 },
                          { id: 'lec-2', title: 'Lesson Two', durationSeconds: 180 },
                          { id: 'lec-3', title: 'Lesson Three', durationSeconds: 240 },
                        ],
                      },
                    ],
                  },
                ],
              },
              enrollment: { id: 'enr-1', progressPercent: 0, completedLessons: [] },
              progressByLesson: {},
            },
          },
        };
      }
      if (url === '/courses/c1/assessments') {
        return { data: { success: true, data: { assessments: [] } } };
      }
      return { data: { success: true, data: {} } };
    });

    renderLearnRoute('/trainee/learn/c1/lessons/lec-1');

    expect(await screen.findByText('Lecture : Lesson One')).toBeInTheDocument();
    expect(screen.getByText('Lesson Three')).toBeInTheDocument();

    const nextBtn = screen.getByRole('button', { name: /^next$/i });
    expect(nextBtn).toBeEnabled();
    await user.click(nextBtn);

    expect(await screen.findByText('Lecture : Lesson Two')).toBeInTheDocument();

    // Advance to final lesson and verify Next disables cleanly
    await user.click(screen.getByRole('button', { name: /^next$/i }));
    expect(await screen.findByText('Lecture : Lesson Three')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^next$/i })).toBeDisabled();
  });

  it('keeps the left-side module sidebar independently scrollable across multiple modules and allows clicking later lessons', async () => {
    const user = userEvent.setup();
    apiClient.get.mockImplementation(async (url) => {
      if (url === '/trainee/learn/c1/state') {
        return {
          data: {
            success: true,
            data: {
              course: {
                id: 'c1',
                title: 'Full Stack System Design',
                phases: [
                  {
                    id: 'ph-1',
                    title: 'Core',
                    modules: [
                      {
                        id: 'm-1',
                        title: 'Module 01: Basics',
                        lectures: [
                          { id: 'lec-1', title: 'Intro', durationSeconds: 120 },
                          { id: 'lec-2', title: 'Setup', durationSeconds: 120 },
                        ],
                      },
                      {
                        id: 'm-2',
                        title: 'Module 02: APIs',
                        lectures: [
                          { id: 'lec-3', title: 'REST Design', durationSeconds: 180 },
                        ],
                      },
                      {
                        id: 'm-3',
                        title: 'Module 03: Scaling',
                        lectures: [
                          { id: 'lec-4', title: 'Caching Strategies', durationSeconds: 240 },
                        ],
                      },
                    ],
                  },
                ],
              },
              enrollment: { id: 'enr-1', progressPercent: 0, completedLessons: [] },
              progressByLesson: {},
            },
          },
        };
      }
      if (url === '/courses/c1/assessments') {
        return { data: { success: true, data: { assessments: [] } } };
      }
      return { data: { success: true, data: {} } };
    });

    renderLearnRoute('/trainee/learn/c1/lessons/lec-1');

    expect(await screen.findByText('Lecture : Intro')).toBeInTheDocument();

    const scrollContainer = screen.getByTestId('learn-module-sidebar-scroll');
    expect(scrollContainer.className).toContain('overflow-y-auto');
    expect(scrollContainer.className).toContain('min-h-0');
    expect(scrollContainer.className).toContain('overscroll-contain');
    expect(scrollContainer.className).not.toContain('flex-col');
    expect(scrollContainer.parentElement?.className).toContain('flex-col');

    await user.click(screen.getByRole('button', { name: /Caching Strategies/i }));
    expect(await screen.findByText('Lecture : Caching Strategies')).toBeInTheDocument();
  });
});
