import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ROLES } from '@shared/constants/roles';
import { HomePage } from '../HomePage.jsx';
import * as AuthContextModule from '@/context/AuthContext.jsx';

function renderHomePage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('HomePage & Navbar Auth Awareness', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows pill Login button and no Get started in navbar when unauthenticated', () => {
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: null,
      status: 'unauthenticated',
      logout: vi.fn(),
    });

    renderHomePage();

    const loginLinks = screen.getAllByRole('link', { name: /^login$/i });
    expect(loginLinks.length).toBeGreaterThan(0);
    expect(loginLinks[0]).toHaveAttribute('href', '/login');
    const header = screen.getByRole('banner');
    expect(header).not.toHaveTextContent(/get started/i);
    expect(screen.queryByRole('button', { name: /user menu/i })).not.toBeInTheDocument();
  });

  it('keeps navbar clean when authenticated and opens user logo dropdown with User Profile, Go to Workspace, and Logout', async () => {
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

    renderHomePage();

    const header = screen.getByRole('banner');
    expect(screen.queryByRole('link', { name: /^login$/i })).not.toBeInTheDocument();
    // Inline name, role badge, Go to workspace, and Sign out buttons must NOT clutter the top bar
    expect(header).not.toHaveTextContent('Meera Nair');
    expect(header).not.toHaveTextContent(/go to workspace/i);
    expect(header).not.toHaveTextContent(/sign out/i);

    const userMenuBtn = screen.getByRole('button', { name: /user menu/i });
    expect(userMenuBtn).toHaveAttribute('aria-expanded', 'false');
    await user.click(userMenuBtn);

    expect(userMenuBtn).toHaveAttribute('aria-expanded', 'true');
    const profileItem = screen.getByRole('menuitem', { name: /user profile/i });
    const workspaceItem = screen.getByRole('menuitem', { name: /go to workspace/i });
    const logoutItem = screen.getByRole('menuitem', { name: /logout/i });

    expect(profileItem).toHaveAttribute('href', '/profile');
    expect(workspaceItem).toHaveAttribute('href', '/trainer');

    await user.click(logoutItem);
    expect(mockLogout).toHaveBeenCalledOnce();
  });
});
