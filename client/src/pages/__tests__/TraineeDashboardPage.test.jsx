import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { ROLES } from '@shared/constants/roles';
import { TraineeDashboardPage } from '../TraineeDashboardPage.jsx';
import * as AuthContextModule from '@/context/AuthContext.jsx';

describe('AppShell and TraineeDashboardPage', () => {
  const mockLogout = vi.fn();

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
      logout: mockLogout,
      logoutAll: vi.fn(),
    });
  });

  it('displays real user details from /auth/me and allows signing out', async () => {
    const user = userEvent.setup();
    mockLogout.mockResolvedValueOnce();

    render(
      <MemoryRouter>
        <TraineeDashboardPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: /welcome, asha rao/i })).toBeInTheDocument();
    expect(screen.getAllByText('asha@example.com').length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: /account menu/i }));
    await user.click(screen.getByRole('menuitem', { name: /^sign out$/i }));

    expect(mockLogout).toHaveBeenCalledOnce();
  });
});
