import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { ROLES } from '@shared/constants/roles';
import { Navbar } from '../Navbar.jsx';
import * as AuthContextModule from '@/context/AuthContext.jsx';

function renderNavbar() {
  return render(
    <MemoryRouter>
      <Navbar />
    </MemoryRouter>
  );
}

describe('Navbar Unified Layout & User Avatar Dropdown', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each([
    { role: ROLES.TRAINEE, expectedWorkspace: '/trainee/overview', initials: 'AR' },
    { role: ROLES.TRAINER, expectedWorkspace: '/trainer', initials: 'AR' },
    { role: ROLES.ADMIN, expectedWorkspace: '/admin/trainers', initials: 'AR' },
  ])(
    'renders identical clean navbar for $role with phone icon to the left of user logo and dropdown actions',
    async ({ role, expectedWorkspace, initials }) => {
      const user = userEvent.setup();
      const mockLogout = vi.fn().mockResolvedValueOnce();

      vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
        user: {
          id: 'u1',
          firstName: 'Asha',
          lastName: 'Rao',
          email: 'asha@example.com',
          role,
        },
        status: 'authenticated',
        logout: mockLogout,
      });

      renderNavbar();

      expect(screen.getByRole('link', { name: 'Online Courses' })).toBeInTheDocument();
      const testSeriesLink = screen.getByRole('link', { name: 'Test Series' });
      expect(testSeriesLink).toHaveAttribute(
        'href',
        'https://test.sanfoundry.com/programming-tests/'
      );
      expect(testSeriesLink).toHaveAttribute('target', '_blank');
      expect(testSeriesLink).toHaveAttribute('rel', 'noopener noreferrer');
      expect(testSeriesLink.getAttribute('href')).not.toContain('/app/competencies');

      const studyMaterialLink = screen.getByRole('link', { name: 'Study Material' });
      expect(studyMaterialLink).toHaveAttribute(
        'href',
        'https://github.com/EbookFoundation/free-programming-books/blob/main/courses/free-courses-hi.md'
      );
      expect(studyMaterialLink).toHaveAttribute('target', '_blank');
      expect(studyMaterialLink).toHaveAttribute('rel', 'noopener noreferrer');

      expect(screen.getByRole('link', { name: 'About Us' })).toHaveAttribute('href', '/about');
      expect(screen.getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '/contact');

      const callButtons = screen.getAllByRole('button', { name: /request a callback/i });
      const userMenuBtn = screen.getByRole('button', { name: /user menu/i });
      expect(userMenuBtn).toHaveTextContent(initials);

      // Phone icon must appear before (to the left of) the user logo in DOM order
      const positionMask = callButtons[0].compareDocumentPosition(userMenuBtn);
      expect(positionMask & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

      await user.click(userMenuBtn);
      expect(screen.getByRole('menuitem', { name: /user profile/i })).toHaveAttribute(
        'href',
        '/profile'
      );
      expect(screen.getByRole('menuitem', { name: /go to workspace/i })).toHaveAttribute(
        'href',
        expectedWorkspace
      );

      // Escape closes dropdown
      await user.keyboard('{Escape}');
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();

      // Outside click closes dropdown
      await user.click(userMenuBtn);
      expect(screen.getByRole('menu')).toBeInTheDocument();
      await user.click(document.body);
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    }
  );
});
