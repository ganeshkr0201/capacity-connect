import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router';
import { ContactPage } from '../ContactPage.jsx';
import { TermsPage } from '../TermsPage.jsx';
import { PolicyPage } from '../PolicyPage.jsx';
import { apiClient } from '@/lib/api-client.js';

const mockUseAuth = vi.fn();

vi.mock('@/lib/api-client.js', () => ({
  apiClient: {
    post: vi.fn(),
  },
}));

vi.mock('@/context/AuthContext.jsx', () => ({
  useAuth: () => mockUseAuth(),
}));

function renderWithRouter(ui, initialEntry) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/contact" element={ui} />
          <Route path="/terms" element={ui} />
          <Route path="/policy" element={ui} />
          <Route path="/about" element={<div>About Us Route</div>} />
          <Route path="/login" element={<div>Login Page Route</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('ContactPage (/contact)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('redirects unauthenticated visitors to /login when attempting to send an inquiry', async () => {
    const user = userEvent.setup();
    mockUseAuth.mockReturnValue({ user: null, status: 'unauthenticated', logout: vi.fn() });

    renderWithRouter(<ContactPage />, '/contact');

    expect(screen.getByRole('heading', { level: 1, name: /contact/i })).toBeInTheDocument();
    expect(screen.queryByText(/guidance by role/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /send inquiry|sign in to send inquiry/i }));

    expect(await screen.findByText('Login Page Route')).toBeInTheDocument();
    expect(apiClient.post).not.toHaveBeenCalled();
  });

  it('validates and submits inquiry via POST /public/contact when authenticated, showing reference ID confirmation', async () => {
    const user = userEvent.setup();
    mockUseAuth.mockReturnValue({
      user: {
        id: 'u-1',
        firstName: 'Aarav',
        lastName: 'Sharma',
        email: 'aarav@example.com',
        role: 'trainee',
      },
      status: 'authenticated',
      logout: vi.fn(),
    });

    apiClient.post.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          referenceId: 'tkt-999',
          supportEmail: 'support@capacityconnect.in',
          message:
            'Inquiry #tkt-999 sent to support@capacityconnect.in. Our team will follow up via email or phone.',
        },
      },
    });

    renderWithRouter(<ContactPage />, '/contact');

    expect(screen.getByText(/support@capacityconnect\.in/i)).toBeInTheDocument();
    expect(screen.getByText(/\+91 6205106008/i)).toBeInTheDocument();

    // Submit without phone/message -> validation error
    await user.click(screen.getByRole('button', { name: /send inquiry/i }));
    expect(await screen.findByText(/please enter a valid phone number/i)).toBeInTheDocument();
    expect(apiClient.post).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/phone number/i), '9876543210');
    await user.selectOptions(screen.getByLabelText(/role \/ topic/i), 'Trainee Support');
    await user.type(screen.getByLabelText(/subject/i), 'Course enrollment question');
    await user.type(screen.getByLabelText(/message/i), 'Need help accessing the React course module.');

    await user.click(screen.getByRole('button', { name: /send inquiry/i }));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        '/public/contact',
        expect.objectContaining({
          fullName: 'Aarav Sharma',
          email: 'aarav@example.com',
          phone: '9876543210',
          topic: 'Trainee Support',
          subject: 'Course enrollment question',
          message: 'Need help accessing the React course module.',
        })
      );
    });
    expect(
      await screen.findByText(/Inquiry #tkt-999 sent to support@capacityconnect\.in/i)
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/subject/i)).toHaveValue('');
    expect(screen.getByLabelText(/message/i)).toHaveValue('');
  });
});

describe('TermsPage (/terms)', () => {
  it('renders table of contents and all 6 Capacity Connect Pvt. Ltd. Terms of Service sections', () => {
    mockUseAuth.mockReturnValue({ user: null, status: 'unauthenticated', logout: vi.fn() });
    renderWithRouter(<TermsPage />, '/terms');

    expect(screen.getByRole('heading', { level: 1, name: /terms of service/i })).toBeInTheDocument();
    expect(screen.getAllByText(/capacity connect pvt\. ltd\./i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('heading', { name: /1\. acceptance of terms/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /2\. user roles & account responsibilities/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /3\. courses, assessments, & certificate eligibility/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /4\. intellectual property & acceptable use/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /5\. service availability, modifications, & limitation of liability/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /6\. governing law & contact information/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /support@capacityconnect\.in/i })).toBeInTheDocument();
  });
});

describe('PolicyPage (/policy)', () => {
  it('renders all 5 Privacy Policy sections for Capacity Connect Pvt. Ltd.', () => {
    mockUseAuth.mockReturnValue({ user: null, status: 'unauthenticated', logout: vi.fn() });
    renderWithRouter(<PolicyPage />, '/policy');

    expect(screen.getByRole('heading', { level: 1, name: /privacy policy/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /1\. information we collect/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /2\. how we use information/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /3\. cookies, authentication sessions, & data security/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /4\. data retention, user rights, & third-party services/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /5\. policy updates & contact details/i })).toBeInTheDocument();
    expect(screen.getByText(/httponly/i)).toBeInTheDocument();
  });
});
