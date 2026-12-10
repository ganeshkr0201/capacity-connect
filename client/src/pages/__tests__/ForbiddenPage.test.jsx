import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { ROLES } from '@shared/constants/roles';
import { ROUTES } from '@/config/routes.js';
import { ForbiddenPage } from '../ForbiddenPage.jsx';

const mockUseAuth = vi.fn();

vi.mock('@/context/AuthContext.jsx', () => ({
  useAuth: () => mockUseAuth(),
}));

describe('ForbiddenPage', () => {
  beforeEach(() => {
    mockUseAuth.mockReset();
  });

  it('links authenticated trainee back to trainee dashboard', () => {
    mockUseAuth.mockReturnValue({
      status: 'authenticated',
      user: { role: ROLES.TRAINEE },
    });

    render(
      <MemoryRouter>
        <ForbiddenPage />
      </MemoryRouter>
    );

    expect(screen.getByText('403')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Access denied/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Go to your workspace/i })).toHaveAttribute(
      'href',
      ROUTES.TRAINEE_OVERVIEW
    );
  });

  it('links unauthenticated visitors back to home', () => {
    mockUseAuth.mockReturnValue({
      status: 'unauthenticated',
      user: null,
    });

    render(
      <MemoryRouter>
        <ForbiddenPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: /Go to your workspace/i })).toHaveAttribute(
      'href',
      ROUTES.HOME
    );
  });
});
