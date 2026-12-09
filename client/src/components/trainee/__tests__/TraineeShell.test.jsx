import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { ROLES } from '@shared/constants/roles';
import { ROUTES } from '@/config/routes.js';
import { TraineeShell } from '../TraineeShell.jsx';

const mockLogout = vi.fn();
const mockUseAuth = vi.fn();

vi.mock('@/context/AuthContext.jsx', () => ({
  useAuth: () => mockUseAuth(),
}));

describe('TraineeShell (Sidebar + TopBar)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue({
      user: {
        id: 'u1',
        firstName: 'Asha',
        lastName: 'Rao',
        email: 'asha@example.com',
        role: ROLES.TRAINEE,
      },
      logout: mockLogout,
    });
  });

  it('renders 4 trainee sidebar links in order and highlights the active item', () => {
    render(
      <MemoryRouter initialEntries={[ROUTES.TRAINEE_OVERVIEW]}>
        <TraineeShell streakDays={5} profilePercent={60}>
          <div>Overview Body</div>
        </TraineeShell>
      </MemoryRouter>
    );

    const navLinks = [
      { name: 'Explore Courses', href: ROUTES.TRAINEE_EXPLORE },
      { name: 'Overview', href: ROUTES.TRAINEE_OVERVIEW },
      { name: 'My Courses', href: ROUTES.TRAINEE_MY_COURSES },
      { name: 'Support', href: ROUTES.TRAINEE_SUPPORT },
    ];

    navLinks.forEach(({ name, href }) => {
      const link = screen.getByRole('link', { name });
      expect(link).toHaveAttribute('href', href);
    });

    const activeLink = screen.getByRole('link', { name: 'Overview' });
    expect(activeLink.className).toContain('bg-trainee-primary-tint');
    expect(activeLink.className).toContain('text-trainee-primary');
    expect(screen.getByText('Overview Body')).toBeInTheDocument();
  });

  it('renders streak, profile completion prompt (<100%), Refer & Earn, and avatar menu actions', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={[ROUTES.TRAINEE_EXPLORE]}>
        <TraineeShell streakDays={7} profilePercent={65} rightRail={<div>Right Rail</div>}>
          <div>Main Content</div>
        </TraineeShell>
      </MemoryRouter>
    );

    expect(screen.getByText(/7/)).toBeInTheDocument();
    expect(screen.getByText(/please complete profile/i)).toBeInTheDocument();
    expect(screen.getByText('65%')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /complete profile/i })).toHaveAttribute(
      'href',
      ROUTES.PROFILE
    );
    expect(screen.getByRole('button', { name: /refer & earn/i })).toBeInTheDocument();
    expect(screen.getByText('Right Rail')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /account menu/i }));
    expect(screen.getByRole('menuitem', { name: /profile/i })).toHaveAttribute('href', ROUTES.PROFILE);
    await user.click(screen.getByRole('menuitem', { name: /sign out/i }));
    expect(mockLogout).toHaveBeenCalledOnce();
  });

  it('hides the "Please complete profile" banner when profilePercent is 100', () => {
    render(
      <MemoryRouter initialEntries={[ROUTES.TRAINEE_OVERVIEW]}>
        <TraineeShell streakDays={3} profilePercent={100}>
          <div>Overview Body</div>
        </TraineeShell>
      </MemoryRouter>
    );

    expect(screen.queryByText(/please complete profile/i)).not.toBeInTheDocument();
  });
});
