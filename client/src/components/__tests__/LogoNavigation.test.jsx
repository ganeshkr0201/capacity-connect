import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { ROLES, USER_STATUS } from '@capacity-connect/shared';
import { TraineeShell } from '@/components/trainee/TraineeShell.jsx';
import { TrainerShell } from '@/components/trainer/TrainerShell.jsx';
import { AppShell } from '@/components/layout/AppShell.jsx';
import { TraineeCourseHeader } from '@/components/trainee/TraineeCourseHeader.jsx';
import * as AuthContextModule from '@/context/AuthContext.jsx';

describe('Logo links to "/" across all roles and shell states', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('links Capacity Connect logo to "/" in TraineeShell (open sidebar & collapsed top bar) without nested interactive elements', async () => {
    const user = userEvent.setup();
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: {
        id: 't1',
        firstName: 'Asha',
        lastName: 'Rao',
        email: 'asha@example.com',
        role: ROLES.TRAINEE,
        status: USER_STATUS.ACTIVE,
      },
      logout: vi.fn(),
      logoutAll: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/trainee/overview']}>
        <TraineeShell>
          <div>Body</div>
        </TraineeShell>
      </MemoryRouter>
    );

    const openLogoLink = screen.getByRole('link', { name: 'Capacity Connect' });
    expect(openLogoLink).toHaveAttribute('href', '/');
    expect(openLogoLink.closest('button')).toBeNull();
    expect(openLogoLink.querySelector('button')).toBeNull();

    await user.click(screen.getByRole('button', { name: /toggle sidebar/i }));
    const collapsedLogoLink = screen.getByRole('link', { name: 'Capacity Connect' });
    expect(collapsedLogoLink).toHaveAttribute('href', '/');
    expect(collapsedLogoLink.closest('button')).toBeNull();
  });

  it('links Capacity Connect logo to "/" in TrainerShell (open sidebar & collapsed top bar)', async () => {
    const user = userEvent.setup();
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: {
        id: 'tr1',
        firstName: 'Kavita',
        lastName: 'Nair',
        email: 'kavita@example.com',
        role: ROLES.TRAINER,
        status: USER_STATUS.ACTIVE,
      },
      logout: vi.fn(),
      logoutAll: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/trainer']}>
        <TrainerShell title="Overview">
          <div>Body</div>
        </TrainerShell>
      </MemoryRouter>
    );

    const openLogoLink = screen.getByRole('link', { name: 'Capacity Connect' });
    expect(openLogoLink).toHaveAttribute('href', '/');

    await user.click(screen.getByRole('button', { name: /toggle sidebar/i }));
    const collapsedLogoLink = screen.getByRole('link', { name: 'Capacity Connect' });
    expect(collapsedLogoLink).toHaveAttribute('href', '/');
  });

  it('links Capacity Connect logo to "/" in AppShell (admin) and TraineeCourseHeader', () => {
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: {
        id: 'a1',
        firstName: 'Admin',
        lastName: 'User',
        email: 'admin@example.com',
        role: ROLES.ADMIN,
        status: USER_STATUS.ACTIVE,
      },
      logout: vi.fn(),
      logoutAll: vi.fn(),
    });

    const { unmount } = render(
      <MemoryRouter initialEntries={['/admin/trainers']}>
        <AppShell title="Admin">
          <div>Body</div>
        </AppShell>
      </MemoryRouter>
    );

    const adminLogos = screen.getAllByRole('link', { name: 'Capacity Connect' });
    adminLogos.forEach((link) => expect(link).toHaveAttribute('href', '/'));
    unmount();

    render(
      <MemoryRouter>
        <TraineeCourseHeader />
      </MemoryRouter>
    );
    expect(screen.getByRole('link', { name: 'Capacity Connect' })).toHaveAttribute('href', '/');
  });
});
