import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HomePage } from '../HomePage.jsx';
import { apiClient } from '@/lib/api-client.js';
import * as AuthContextModule from '@/context/AuthContext.jsx';

vi.mock('@/lib/api-client.js', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

function renderHomePage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<div>Login Page Route</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('HomePage Allen-style Navbar, Cleanup, Live Skills & Metrics, and Minimal Footer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: null,
      status: 'unauthenticated',
      logout: vi.fn(),
    });
  });

  it('renders Allen-style navbar links and opens Request a Callback modal on call icon click', async () => {
    const user = userEvent.setup();
    apiClient.get.mockResolvedValue({
      data: {
        success: true,
        data: {
          skillCategories: [],
          metrics: { coursesCount: 0, assessmentsCount: 0, enrolledUsersCount: 0, skillsCount: 0 },
        },
      },
    });
    apiClient.post.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          message: 'Callback request received.',
          supportEmail: 'support@capacityconnect.in',
          supportPhone: '6205106008',
        },
      },
    });

    renderHomePage();

    expect(screen.getAllByRole('link', { name: 'Online Courses' }).length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByRole('link', { name: 'Test Series' }).length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByRole('link', { name: 'Study Material' }).length).toBeGreaterThanOrEqual(2);
    const aboutLinks = screen.getAllByRole('link', { name: 'About Us' });
    expect(aboutLinks.length).toBeGreaterThanOrEqual(2);
    for (const link of aboutLinks) {
      expect(link).toHaveAttribute('href', '/about');
    }
    const contactLinks = screen.getAllByRole('link', { name: 'Contact' });
    expect(contactLinks.length).toBeGreaterThanOrEqual(2);
    for (const link of contactLinks) {
      expect(link).toHaveAttribute('href', '/contact');
    }
    expect(screen.getByRole('link', { name: 'Terms of Service' })).toHaveAttribute('href', '/terms');
    expect(screen.getByRole('link', { name: 'Policy' })).toHaveAttribute('href', '/policy');

    // Navbar must render pill Login button (linking to /login) and NOT Get started
    const loginLink = screen.getByRole('link', { name: /^login$/i });
    expect(loginLink).toHaveAttribute('href', '/login');
    const header = screen.getByRole('banner');
    expect(header).not.toHaveTextContent(/get started/i);
    expect(header).not.toHaveTextContent(/sign in/i);

    const callBtn = screen.getAllByRole('button', { name: /request a callback/i })[0];
    await user.click(callBtn);

    expect(await screen.findByText('Login Page Route')).toBeInTheDocument();
    expect(apiClient.post).not.toHaveBeenCalled();
  });

  it('removes COMPETENCY-BASED LEARNING, Choose your role, and How it works sections', async () => {
    apiClient.get.mockResolvedValue({
      data: {
        success: true,
        data: {
          skillCategories: [],
          metrics: { coursesCount: 0, assessmentsCount: 0, enrolledUsersCount: 0, skillsCount: 0 },
        },
      },
    });

    renderHomePage();

    expect(screen.queryByText(/competency-based learning/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /choose your role/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /how it works/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /see how it works/i })).not.toBeInTheDocument();
  });

  it('renders live trainer-added SKILL CATEGORIES and real-time database metrics, plus minimalist Capacity Connect footer', async () => {
    apiClient.get.mockResolvedValue({
      data: {
        success: true,
        data: {
          skillCategories: [
            {
              id: 'javascript',
              title: 'Javascript',
              courseCount: 1,
              chips: ['ES6'],
            },
            {
              id: 'artificial-intelligence',
              title: 'Artificial Intelligence',
              courseCount: 1,
              chips: ['LLMs', 'Agents'],
              iconUrl: 'https://cdn-icons-png.flaticon.com/512/8637/8637099.png',
            },
            {
              id: 'cloud-engineering',
              title: 'Cloud Engineering',
              courseCount: 3,
              chips: ['Kubernetes', 'Terraform'],
            },
          ],
          metrics: {
            coursesCount: 4,
            assessmentsCount: 2,
            enrolledUsersCount: 9,
            skillsCount: 5,
          },
        },
      },
    });

    renderHomePage();

    expect(await screen.findByText('Cloud Engineering')).toBeInTheDocument();
    expect(screen.getByText('Kubernetes')).toBeInTheDocument();
    expect(screen.getByText('Terraform')).toBeInTheDocument();
    expect(screen.queryByText('Data Analysis')).not.toBeInTheDocument();

    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('9')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.queryByText('500+')).not.toBeInTheDocument();

    // Banner slideshow must sit between "Built to measure real progress" and "Learning Resources"
    const statsHeading = screen.getByRole('heading', { name: 'Built to measure real progress' });
    const bannerSection = screen.getByRole('region', { name: /homepage highlights/i });
    const resourcesHeading = screen.getByRole('heading', { name: 'Learning Resources' });
    const trainersSection = screen.getByRole('region', { name: 'Meet Our Trainers' });
    expect(
      statsHeading.compareDocumentPosition(bannerSection) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      bannerSection.compareDocumentPosition(resourcesHeading) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    // Meet Our Trainers must sit below Learning Resources
    expect(
      resourcesHeading.compareDocumentPosition(trainersSection) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();

    // JavaScript & Artificial Intelligence category cards render Flaticon icons with alt text and onError fallback
    const jsImg = screen.getByAltText('JavaScript icon');
    expect(jsImg).toHaveAttribute(
      'src',
      'https://cdn-icons-png.flaticon.com/512/5968/5968292.png'
    );
    const jsCard = jsImg.closest('article');
    expect(jsCard).not.toBeNull();
    expect(jsCard).toHaveTextContent('JavaScript');

    const aiImg = screen.getByAltText('Artificial Intelligence icon');
    expect(aiImg).toHaveAttribute(
      'src',
      'https://cdn-icons-png.flaticon.com/512/8637/8637099.png'
    );

    // onError fallback swaps to styled topic-initial badge without broken image
    fireEvent.error(jsImg);
    expect(screen.queryByAltText('JavaScript icon')).not.toBeInTheDocument();
    expect(jsCard).toHaveTextContent('J');

    const footer = screen.getByRole('contentinfo');
    expect(footer).toHaveTextContent('Capacity Connect Pvt. Ltd. © All Rights Reserved.');
    expect(footer).not.toHaveTextContent(/SIH26075/i);
    expect(footer).not.toHaveTextContent(/Choose your role/i);
    expect(footer).not.toHaveTextContent(/How it works/i);

    // Working module links in footer
    expect(screen.getAllByRole('link', { name: 'Online Courses' }).length).toBeGreaterThanOrEqual(2);
    for (const link of screen.getAllByRole('link', { name: 'Test Series' })) {
      expect(link).toHaveAttribute('href', 'https://test.sanfoundry.com/programming-tests/');
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
    for (const link of screen.getAllByRole('link', { name: 'Study Material' })) {
      expect(link).toHaveAttribute(
        'href',
        'https://github.com/EbookFoundation/free-programming-books/blob/main/courses/free-courses-hi.md'
      );
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
    expect(screen.getByRole('link', { name: 'Skill Gap Assessments' })).toHaveAttribute(
      'href',
      '/trainee/explore'
    );
    expect(screen.getByRole('link', { name: 'Certifications' })).toHaveAttribute(
      'href',
      '/trainee/overview'
    );
    expect(screen.getByRole('link', { name: 'Support & Callback' })).toHaveAttribute(
      'href',
      '/trainee/support'
    );

    // Social icons with accessible labels and safe external attributes
    for (const label of ['LinkedIn', 'Instagram', 'Twitter']) {
      const socialLink = screen.getByRole('link', { name: label });
      expect(socialLink).toHaveAttribute('target', '_blank');
      expect(socialLink).toHaveAttribute('rel', 'noopener noreferrer');
      expect(socialLink.getAttribute('href')).toMatch(/^https:\/\//);
    }
  });

  it('shows clean empty state when no trainer courses/skills exist yet', async () => {
    apiClient.get.mockResolvedValue({
      data: {
        success: true,
        data: {
          skillCategories: [],
          metrics: {
            coursesCount: 0,
            assessmentsCount: 0,
            enrolledUsersCount: 0,
            skillsCount: 0,
          },
        },
      },
    });

    renderHomePage();

    expect(
      await screen.findByText(/no trainer-published skill categories yet/i)
    ).toBeInTheDocument();
  });
});
