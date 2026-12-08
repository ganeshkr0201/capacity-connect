import { useState } from 'react';
import { Link } from 'react-router';
import { LogOut, Menu, X } from 'lucide-react';
import { Badge, Button, Logo } from '@/components/ui';
import { useAuth } from '@/context/AuthContext.jsx';
import { ROUTES, getRoleHomeRoute } from '@/config/routes.js';

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, status, logout } = useAuth();
  const isAuthenticated = status === 'authenticated' && !!user;
  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.email;
  const workspaceRoute = isAuthenticated ? getRoleHomeRoute(user.role) : ROUTES.HOME;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo variant="responsive" to={workspaceRoute} />

        <nav aria-label="Primary" className="hidden items-center gap-6 md:flex">
          <a
            href="#roles"
            className="text-sm font-medium text-ink-secondary transition-colors hover:text-ink"
          >
            Roles
          </a>
          <a
            href="#how-it-works"
            className="text-sm font-medium text-ink-secondary transition-colors hover:text-ink"
          >
            How it works
          </a>
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {isAuthenticated ? (
            <>
              <span className="max-w-[160px] truncate text-sm font-medium text-ink">
                {fullName}
              </span>
              <Badge variant="primary">{user.role}</Badge>
              <Link to={workspaceRoute}>
                <Button variant="primary" size="sm">
                  Go to workspace
                </Button>
              </Link>
              <Button variant="ghost" size="sm" onClick={() => logout()}>
                <LogOut className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                Sign out
              </Button>
            </>
          ) : (
            <>
              <Link to={ROUTES.LOGIN}>
                <Button variant="ghost" size="sm">
                  Sign in
                </Button>
              </Link>
              <Link to={ROUTES.REGISTER}>
                <Button variant="primary" size="sm">
                  Get started
                </Button>
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] text-ink-secondary hover:bg-slate-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 md:hidden"
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? (
            <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          )}
        </button>
      </div>

      {mobileOpen && (
        <div
          id="mobile-nav"
          className="border-t border-slate-200 bg-white px-4 py-4 md:hidden"
        >
          <nav aria-label="Mobile" className="flex flex-col gap-2">
            <a
              href="#roles"
              onClick={() => setMobileOpen(false)}
              className="flex min-h-[44px] items-center rounded-[8px] px-3 text-sm font-medium text-ink-secondary hover:bg-slate-50 hover:text-ink"
            >
              Roles
            </a>
            <a
              href="#how-it-works"
              onClick={() => setMobileOpen(false)}
              className="flex min-h-[44px] items-center rounded-[8px] px-3 text-sm font-medium text-ink-secondary hover:bg-slate-50 hover:text-ink"
            >
              How it works
            </a>
            <div className="mt-2 flex flex-col gap-2 border-t border-slate-100 pt-3">
              {isAuthenticated ? (
                <>
                  <div className="flex items-center justify-between px-1 py-1 text-sm">
                    <span className="truncate font-medium text-ink">{fullName}</span>
                    <Badge variant="primary">{user.role}</Badge>
                  </div>
                  <Link to={workspaceRoute} onClick={() => setMobileOpen(false)}>
                    <Button variant="primary" className="w-full">
                      Go to workspace
                    </Button>
                  </Link>
                  <Button
                    variant="secondary"
                    className="w-full"
                    onClick={async () => {
                      setMobileOpen(false);
                      await logout();
                    }}
                  >
                    Sign out
                  </Button>
                </>
              ) : (
                <>
                  <Link to={ROUTES.LOGIN} onClick={() => setMobileOpen(false)}>
                    <Button variant="secondary" className="w-full">
                      Sign in
                    </Button>
                  </Link>
                  <Link to={ROUTES.REGISTER} onClick={() => setMobileOpen(false)}>
                    <Button variant="primary" className="w-full">
                      Get started
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
