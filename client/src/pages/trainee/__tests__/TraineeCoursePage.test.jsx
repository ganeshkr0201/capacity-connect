import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { ROLES } from '@shared/constants/roles';
import { apiClient } from '@/lib/api-client.js';
import * as AuthContextModule from '@/context/AuthContext.jsx';
import { TraineeCoursePage } from '../TraineeCoursePage.jsx';

vi.mock('@/lib/api-client.js', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

function renderCourseRoute(slug = 'applied-ai-engineering') {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[`/trainee/courses/${slug}`]}>
        <Routes>
          <Route path="/trainee/courses/:slug" element={<TraineeCoursePage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Step 1 (Parts 1 & 2): Free & Trimmed TraineeCoursePage', () => {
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

  it('shows Free for everyone, Start Learning CTA, trimmed offerings, and hides paid/removed sections', async () => {
    apiClient.get.mockImplementation(async (url) => {
      if (url === '/courses/applied-ai-engineering') {
        return {
          data: {
            success: true,
            data: {
              course: {
                id: 'c1',
                slug: 'applied-ai-engineering',
                title: 'Applied AI Systems Engineering',
                description: 'Master end-to-end competency engineering.',
                category: 'AI & Data',
                badgeLabel: '#Bestseller',
                language: 'English',
                commencementDate: 'Open Enrollment',
                duration: 16,
                deliveryMode: 'Live + Recorded',
                certificationLabel: 'Verified',
                tools: ['Python', 'Docker'],
                testimonials: [
                  { id: 'tm1', name: 'Arjun K.', role: 'Backend Engineer', quote: 'Strong capstone.' },
                ],
                faqs: [
                  { id: 'fq1', question: 'Is this course free?', answer: 'Yes, free for everyone.' },
                ],
              },
            },
          },
        };
      }
      if (url === '/enrollments/me') {
        return { data: { success: true, data: { enrollments: [] } } };
      }
      return { data: { success: true, data: {} } };
    });

    renderCourseRoute();

    expect(await screen.findByText('Free for everyone')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /start learning/i }).length).toBeGreaterThan(0);

    // Paid & removed items must be completely absent
    expect(screen.queryByText(/buy now/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/emi/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/choose your plan/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/our alumni are placed at/i)).not.toBeInTheDocument();
    expect(screen.queryByText('Course Curriculum')).not.toBeInTheDocument();
    expect(screen.queryByText('Mentors')).not.toBeInTheDocument();
    expect(screen.queryByText('Job Assistance')).not.toBeInTheDocument();
    expect(screen.queryByText('Hiring Partners')).not.toBeInTheDocument();
    expect(screen.queryByText(/\(premium/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/\(pro\)/i)).not.toBeInTheDocument();

    // Sticky bottom nav has only the 5 trimmed section links + Start Learning
    const nav = screen.getByRole('navigation', { name: /page sections/i });
    expect(nav).toHaveTextContent('Overview');
    expect(nav).toHaveTextContent('Offerings');
    expect(nav).toHaveTextContent('Certifications');
    expect(nav).toHaveTextContent('Testimonial');
    expect(nav).toHaveTextContent('FAQs');
    expect(nav).not.toHaveTextContent('Curriculum');
    expect(nav).not.toHaveTextContent('Mentors');
    expect(nav).not.toHaveTextContent('Placement');
    expect(nav).not.toHaveTextContent('Plans');

    // Get Certified uses lesson completion & assignment score thresholds (not attendance)
    expect(screen.queryByText(/attendance/i)).not.toBeInTheDocument();
    expect(screen.getAllByText(/lesson completion/i).length).toBeGreaterThan(0);
  });

  it('shows Continue Learning when enrolled and hides Testimonial/FAQs nav links when data is empty', async () => {
    apiClient.get.mockImplementation(async (url) => {
      if (url === '/courses/minimal-course') {
        return {
          data: {
            success: true,
            data: {
              course: {
                id: 'c2',
                slug: 'minimal-course',
                title: 'Minimal Course',
                description: 'A clean free course.',
                category: 'Safety',
                testimonials: [],
                faqs: [],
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
              enrollments: [{ id: 'e1', courseId: 'c2', progressPercent: 20 }],
            },
          },
        };
      }
      return { data: { success: true, data: {} } };
    });

    renderCourseRoute('minimal-course');

    expect(await screen.findByText('Free for everyone')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /continue learning/i }).length).toBeGreaterThan(0);

    const nav = screen.getByRole('navigation', { name: /page sections/i });
    expect(nav).not.toHaveTextContent('Testimonial');
    expect(nav).not.toHaveTextContent('FAQs');
  });
});
