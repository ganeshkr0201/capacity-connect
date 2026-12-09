import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { ROLES } from '@shared/constants/roles';
import { HomePage } from '../HomePage.jsx';
import * as AuthContextModule from '@/context/AuthContext.jsx';

describe('HomePage & Navbar Auth Awareness', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows Sign in and Get started when unauthenticated', () => {
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: null,
      status: 'unauthenticated',
      logout: vi.fn(),
    });

    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    expect(screen.getAllByRole('link', { name: 'Sign in' }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: 'Get started' }).length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: /sign out/i })).not.toBeInTheDocument();
  });

  it('shows workspace link, role badge, and sign out when authenticated', async () => {
    const user = userEvent.setup();
    const mockLogout = vi.fn().mockResolvedValueOnce();

    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: {
        id: 'u1',
        firstName: 'Meera',
        lastName: 'Nair',
        email: 'meera@example.com',
        role: ROLES.TRAINER,
        status: 'active',
      },
      status: 'authenticated',
      logout: mockLogout,
    });

    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    expect(screen.queryByRole('link', { name: 'Sign in' })).not.toBeInTheDocument();
    const workspaceLinks = screen.getAllByRole('link', { name: /go to workspace/i });
    expect(workspaceLinks[0]).toHaveAttribute('href', '/trainer');
    expect(screen.getByText('Meera Nair')).toBeInTheDocument();

    // The Navbar (header) and the Footer both offer sign-out; use the
    // header one, scoped to the <header> landmark to stay unambiguous.
    const header = screen.getByRole('banner');
    await user.click(within(header).getByRole('button', { name: /sign out/i }));
    expect(mockLogout).toHaveBeenCalledOnce();
  });
});
