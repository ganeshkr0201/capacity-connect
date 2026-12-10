import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ROLES } from '@capacity-connect/shared';
import { TraineeLearnPage } from '../TraineeLearnPage.jsx';
import { TraineeExamPage } from '../TraineeExamPage.jsx';
import { TraineeCertificatePage } from '../TraineeCertificatePage.jsx';
import { apiClient } from '@/lib/api-client.js';
import * as AuthContextModule from '@/context/AuthContext.jsx';

const mockPdfSave = vi.fn();
const mockPdfText = vi.fn();
vi.mock('jspdf', () => ({
  jsPDF: vi.fn().mockImplementation(() => ({
    setFillColor: vi.fn(),
    rect: vi.fn(),
    addImage: vi.fn(),
    setFont: vi.fn(),
    setFontSize: vi.fn(),
    setTextColor: vi.fn(),
    text: mockPdfText,
    setDrawColor: vi.fn(),
    line: vi.fn(),
    save: mockPdfSave,
  })),
}));

vi.mock('@/lib/api-client.js', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
}));

function renderRoute(initialEntry) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/trainee/learn/:courseId/lessons/:lessonId" element={<TraineeLearnPage />} />
          <Route path="/trainee/courses/:courseId/exam" element={<TraineeExamPage />} />
          <Route path="/trainee/courses/:courseId/certificate" element={<TraineeCertificatePage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Full-Course Exam Gate, Dedicated Exam Page, Dynamic Certificate & PDF Export', () => {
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

  it('locks exam in TraineeLearnPage until 100% lessons are completed, then unlocks link to dedicated exam page', async () => {
    apiClient.get.mockImplementation(async (url) => {
      if (url === '/trainee/learn/c1/state') {
        return {
          data: {
            success: true,
            data: {
              course: {
                id: 'c1',
                title: 'Cloud Architecture',
                phases: [
                  {
                    id: 'ph-1',
                    modules: [
                      {
                        id: 'm1',
                        title: 'Module 01',
                        lectures: [
                          { id: 'l1', title: 'Intro', durationSeconds: 60 },
                          { id: 'l2', title: 'Networking', durationSeconds: 60 },
                        ],
                      },
                    ],
                  },
                ],
              },
              enrollment: { id: 'e1', progressPercent: 50, completedLessons: ['l1'] },
              progressByLesson: { l1: { completed: true } },
            },
          },
        };
      }
      if (url === '/courses/c1/assessments') {
        return {
          data: {
            success: true,
            data: {
              assessments: [{ id: 'a1', title: 'Final Exam', passingScore: 80, questions: [{ id: 'q1' }] }],
              courseCompletion: { allLessonsCompleted: false, lessonsCompleted: 1, totalLessons: 2 },
            },
          },
        };
      }
      return { data: { success: true, data: { status: { eligible: false } } } };
    });

    renderRoute('/trainee/learn/c1/lessons/l1');

    expect(await screen.findByText(/complete all modules to unlock/i)).toBeInTheDocument();
    expect(screen.getByText(/1 of 2 lessons completed/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /exam locked/i })).toBeDisabled();
  });

  it('renders dedicated TraineeExamPage, submits exam, displays certificate template with signatures, and downloads certificate-only PDF', async () => {
    const user = userEvent.setup();
    let examSubmitted = false;
    apiClient.get.mockImplementation(async (url) => {
      if (url === '/trainee/learn/c1/state') {
        return {
          data: {
            success: true,
            data: {
              course: {
                id: 'c1',
                title: 'Cloud Architecture',
                lessons: [{ id: 'l1', title: 'Intro', durationSeconds: 60 }],
              },
              enrollment: { id: 'e1', progressPercent: 100, completedLessons: ['l1'] },
              progressByLesson: { l1: { completed: true } },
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
                  title: 'Final Exam',
                  passingScore: 80,
                  questions: [{ id: 'q1', prompt: 'What is VPC?', options: ['Network', 'Storage'] }],
                },
              ],
              courseCompletion: { allLessonsCompleted: true, lessonsCompleted: 1, totalLessons: 1 },
            },
          },
        };
      }
      if (url === '/trainee/certificates/c1/status') {
        if (!examSubmitted) {
          return {
            data: {
              success: true,
              data: {
                status: {
                  eligible: false,
                  allLessonsCompleted: true,
                  bestScore: null,
                  requiredScore: 80,
                  certificate: null,
                },
              },
            },
          };
        }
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
                  certificateCode: 'CC-2026-XYZ98765',
                  traineeName: 'Asha Rao',
                  traineeSignature: 'Asha Rao',
                  courseTitle: 'Cloud Architecture',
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

    apiClient.post.mockImplementationOnce(async () => {
      examSubmitted = true;
      return {
        data: {
          success: true,
          data: { score: 100, passed: true, passingScore: 80 },
        },
      };
    });
    apiClient.patch.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          certificate: {
            id: 'cert-1',
            certificateCode: 'CC-2026-XYZ98765',
            traineeName: 'Asha Rao',
            traineeSignature: 'Asha K. Rao',
            courseTitle: 'Cloud Architecture',
            trainerName: 'Ananya Bose',
            trainerSignature: 'Ananya Bose (Lead Instructor)',
            scorePercentage: 100,
            issuedAt: '2026-12-07T10:00:00.000Z',
          },
        },
      },
    });

    renderRoute('/trainee/courses/c1/exam');

    expect(await screen.findByRole('heading', { name: 'Final Exam' })).toBeInTheDocument();
    // Before passing with >= 80%, certificate & download/print buttons must NOT be visible
    expect(screen.queryByTestId('certificate-print-area')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /download certificate pdf/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /print certificate/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Network' }));
    await user.click(screen.getByRole('button', { name: /submit exam/i }));

    await waitFor(() =>
      expect(apiClient.post).toHaveBeenCalledWith('/assessments/a1/submit', {
        answers: [{ questionId: 'q1', selectedOptionIndex: 0 }],
      })
    );

    // Even after passing, certificate must NOT render inline on the exam page;
    // instead, a link to the separate certificate page appears
    expect(screen.queryByTestId('certificate-print-area')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /download certificate pdf/i })).not.toBeInTheDocument();
    const viewCertLink = await screen.findByRole('link', { name: /view & download certificate/i });
    expect(viewCertLink).toHaveAttribute('href', '/trainee/courses/c1/certificate');

    // Navigate to the separate dedicated certificate page
    await user.click(viewCertLink);

    // Certificate rendered from certificate-template.png on its own page
    const certArea = await screen.findByTestId('certificate-print-area');
    expect(certArea).toBeInTheDocument();
    expect(screen.getByText('CC-2026-XYZ98765')).toBeInTheDocument();
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(certArea.textContent).not.toContain('CAPACITY CONNECT');

    // Update trainee typed signature
    const sigInput = screen.getByLabelText(/trainee typed signature/i);
    await user.clear(sigInput);
    await user.type(sigInput, 'Asha K. Rao');
    await user.click(screen.getByRole('button', { name: /save signature/i }));
    await waitFor(() =>
      expect(apiClient.patch).toHaveBeenCalledWith('/trainee/certificates/c1/signature', {
        traineeSignature: 'Asha K. Rao',
      })
    );

    // Download Certificate PDF (must not draw duplicate "CAPACITY CONNECT" text)
    await user.click(screen.getByRole('button', { name: /download certificate pdf/i }));
    await waitFor(() => expect(mockPdfSave).toHaveBeenCalledWith('CC-2026-XYZ98765.pdf'));
    const drawnTexts = mockPdfText.mock.calls.map((c) => c[0]);
    expect(drawnTexts).not.toContain('CAPACITY CONNECT');
  });

  it('blocks direct access to TraineeCertificatePage before completing course and passing exam', async () => {
    apiClient.get.mockImplementation(async (url) => {
      if (url === '/trainee/certificates/c1/status') {
        return {
          data: {
            success: true,
            data: {
              status: {
                eligible: false,
                allLessonsCompleted: false,
                bestScore: 60,
                requiredScore: 80,
                certificate: null,
              },
            },
          },
        };
      }
      return { data: { success: true, data: {} } };
    });

    renderRoute('/trainee/courses/c1/certificate');

    expect(await screen.findByRole('heading', { name: /certificate locked/i })).toBeInTheDocument();
    expect(screen.queryByTestId('certificate-print-area')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /download certificate pdf/i })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /go to final exam/i })).toHaveAttribute(
      'href',
      '/trainee/courses/c1/exam'
    );
  });

  it('keeps certificate and PDF download locked when exam score is below 80%', async () => {
    const user = userEvent.setup();
    apiClient.get.mockImplementation(async (url) => {
      if (url === '/trainee/learn/c1/state') {
        return {
          data: {
            success: true,
            data: {
              course: {
                id: 'c1',
                title: 'Cloud Architecture',
                lessons: [{ id: 'l1', title: 'Intro', durationSeconds: 60 }],
              },
              enrollment: { id: 'e1', progressPercent: 100, completedLessons: ['l1'] },
              progressByLesson: { l1: { completed: true } },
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
                  title: 'Final Exam',
                  passingScore: 80,
                  questions: [{ id: 'q1', prompt: 'What is VPC?', options: ['Network', 'Storage'] }],
                },
              ],
              courseCompletion: { allLessonsCompleted: true, lessonsCompleted: 1, totalLessons: 1 },
            },
          },
        };
      }
      return {
        data: {
          success: true,
          data: {
            status: { eligible: false, allLessonsCompleted: true, bestScore: 60, requiredScore: 80, certificate: null },
          },
        },
      };
    });

    apiClient.post.mockResolvedValueOnce({
      data: { success: true, data: { score: 60, passed: false, passingScore: 80 } },
    });

    renderRoute('/trainee/courses/c1/exam');

    expect(await screen.findByRole('heading', { name: 'Final Exam' })).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: 'Storage' }));
    await user.click(screen.getByRole('button', { name: /submit exam/i }));

    expect(await screen.findByText(/Score: 60%/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /retake exam/i })).toBeInTheDocument();
    expect(screen.queryByTestId('certificate-print-area')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /download certificate pdf/i })).not.toBeInTheDocument();
  });
});
