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
                aboutPoints: [
                  { title: 'Mentor-Led Learning', description: 'Guided live sessions.' },
                  { title: 'Build Every Part', description: 'Hands-on implementation exercises.' },
                ],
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

    // 1. About the course does not render green tick rows below the description
    expect(screen.queryByText('Mentor-Led Learning')).not.toBeInTheDocument();
    expect(screen.queryByText('Build Every Part')).not.toBeInTheDocument();

    // 2. Get Certified renders certificate-template.png preview with Capacity Connect logo and course title
    const certPreview = screen.getByTestId('get-certified-template-preview');
    expect(certPreview).toBeInTheDocument();
    const certPreviewImgs = certPreview.querySelectorAll('img');
    expect(Array.from(certPreviewImgs).some((img) => img.getAttribute('src')?.includes('certificate-template'))).toBe(true);
    expect(Array.from(certPreviewImgs).some((img) => img.getAttribute('src')?.includes('new-capacity-connect-logo.png'))).toBe(true);
    expect(certPreview).toHaveTextContent('Applied AI Systems Engineering');
    expect(screen.queryByText('SAMPLE')).not.toBeInTheDocument();

    // 3. Exclusive Course Offerings renders only the 5 specified items with colorful Icons8 images
    const offeringsSection = document.getElementById('offerings');
    expect(offeringsSection).not.toBeNull();
    const expectedOfferings = [
      ['Live Session', 'https://img.icons8.com/?size=100&id=WbNZQ9nlRUcF&format=png&color=000000'],
      ['Doubt Session', 'https://img.icons8.com/?size=100&id=4zmADGTAN6yB&format=png&color=000000'],
      ['Project Led Learning', 'https://img.icons8.com/?size=100&id=107461&format=png&color=000000'],
      ['Stage Wise Assessment', 'https://img.icons8.com/?size=100&id=mBzT9ySeO_go&format=png&color=000000'],
      ['Certification', 'https://img.icons8.com/?size=100&id=P82jR48kvH9z&format=png&color=000000'],
    ];
    for (const [label, src] of expectedOfferings) {
      expect(offeringsSection).toHaveTextContent(label);
      expect(offeringsSection.querySelector(`img[src="${src}"]`)).not.toBeNull();
    }
    expect(offeringsSection.querySelectorAll('img')).toHaveLength(5);
    expect(screen.queryByText('Complete Stack')).not.toBeInTheDocument();
    expect(screen.queryByText('Production Capstone Project')).not.toBeInTheDocument();
    expect(screen.queryByText('AI Mock Interviews')).not.toBeInTheDocument();
    expect(screen.queryByText('Speaking Practice App')).not.toBeInTheDocument();
    expect(screen.queryByText('Resume & LinkedIn Masterclass')).not.toBeInTheDocument();
    expect(screen.queryByText('Soft Skills & Human-Led Mock Interviews')).not.toBeInTheDocument();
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
