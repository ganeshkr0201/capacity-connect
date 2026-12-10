import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import {
  BookOpen,
  ChevronDown,
  ClipboardCheck,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  PanelLeft,
  User,
  X,
} from 'lucide-react';
import { Logo } from '@/components/ui';
import { useAuth } from '@/context/AuthContext.jsx';
import { ROUTES } from '@/config/routes.js';
import { cn } from '@/lib/cn.js';

export const TRAINER_SIDEBAR_ITEMS = [
  { label: 'Overview', to: ROUTES.TRAINER_DASHBOARD, icon: LayoutDashboard },
  { label: 'My Courses', to: ROUTES.TRAINER_COURSES, icon: BookOpen },
  { label: 'Submissions', to: ROUTES.TRAINER_SUBMISSIONS, icon: ClipboardCheck },
  { label: 'Support', to: ROUTES.TRAINER_SUPPORT, icon: LifeBuoy },
];

function TrainerSidebarContent({ onNavigate }) {
  const location = useLocation();

  return (
    <div className="flex h-full flex-col justify-between bg-trainee-surface px-4 py-6">
      <div>
        <div className="px-2">
          <Logo variant="full" height={40} to={ROUTES.HOME} />
        </div>

        <nav aria-label="Trainer navigation" className="mt-8 space-y-1.5">
          {TRAINER_SIDEBAR_ITEMS.map(({ label, to, icon: Icon }) => {
            const active = location.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                onClick={onNavigate}
                className={cn(
                  'flex min-h-[44px] items-center gap-3 rounded-[8px] px-3 py-2 text-sm font-medium transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trainee-primary',
                  active
                    ? 'bg-trainee-primary-tint text-trainee-primary'
                    : 'text-trainee-muted hover:bg-slate-50 hover:text-trainee-ink'
                )}
              >
                <Icon
                  className={cn(
                    'h-4 w-4 shrink-0',
                    active ? 'text-trainee-primary' : 'text-trainee-muted'
                  )}
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

export function TrainerShell({ title, subtitle, actions = null, children }) {
  const { user, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [isDesktop, setIsDesktop] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true;
    return window.matchMedia('(min-width: 1024px)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e) => setIsDesktop(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const isSidebarVisible = isDesktop ? desktopSidebarOpen : drawerOpen;
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.email;
  const initials =
    [user?.firstName?.[0], user?.lastName?.[0]].filter(Boolean).join('').toUpperCase() || 'T';

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        setMenuOpen(false);
      }
    };
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <div className="min-h-screen bg-page text-trainee-ink">
      {/* Desktop 256px sidebar */}
      {desktopSidebarOpen && (
        <aside className="hidden border-r border-trainee-border bg-trainee-surface lg:fixed lg:inset-y-0 lg:left-0 lg:block lg:w-64">
          <TrainerSidebarContent />
        </aside>
      )}

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-trainee-ink/30"
            aria-hidden="true"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-64 border-r border-trainee-border bg-trainee-surface shadow-lg">
            <div className="flex justify-end px-3 pt-3">
              <button
                type="button"
                aria-label="Close navigation drawer"
                onClick={() => setDrawerOpen(false)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] text-trainee-muted hover:bg-slate-100 hover:text-trainee-ink"
              >
                <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
            <TrainerSidebarContent onNavigate={() => setDrawerOpen(false)} />
          </aside>
        </div>
      )}

      <div className={desktopSidebarOpen ? 'lg:pl-64 transition-[padding] duration-200' : 'lg:pl-0 transition-[padding] duration-200'}>
        {/* 80px Top bar (no streak, profile nag, or Refer & Earn) */}
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between gap-3 border-b border-trainee-border bg-trainee-surface px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation drawer"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] text-trainee-muted hover:bg-slate-100 hover:text-trainee-ink lg:hidden"
            >
              <Menu className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Toggle sidebar"
              aria-expanded={desktopSidebarOpen}
              onClick={() => setDesktopSidebarOpen((v) => !v)}
              className="hidden min-h-[40px] min-w-[40px] items-center justify-center rounded-[8px] border border-trainee-border bg-trainee-surface text-trainee-muted hover:bg-slate-50 hover:text-trainee-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trainee-primary lg:inline-flex"
            >
              <PanelLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
            {!isSidebarVisible && (
              <Logo variant="mark" height={34} to={ROUTES.HOME} />
            )}
            <div className="min-w-0">
              {title && (
                <h1 className="truncate text-lg font-bold tracking-tight text-trainee-ink">
                  {title}
                </h1>
              )}
              {subtitle && (
                <p className="hidden truncate text-xs text-trainee-muted sm:block">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {actions}
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                className="flex min-h-[44px] items-center gap-2 rounded-[8px] border border-trainee-border bg-trainee-surface px-2.5 py-1.5 text-sm font-medium text-trainee-ink hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trainee-primary"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-trainee-primary text-xs font-bold text-white">
                  {initials}
                </span>
                <span className="hidden max-w-[120px] truncate sm:inline">{fullName}</span>
                <ChevronDown className="h-4 w-4 text-trainee-muted" strokeWidth={1.75} aria-hidden="true" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full z-30 mt-2 w-48 rounded-[12px] border border-trainee-border bg-trainee-surface py-1.5 shadow-lg"
                >
                  <Link
                    to={ROUTES.PROFILE}
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-trainee-ink hover:bg-trainee-primary-tint"
                  >
                    <User className="h-4 w-4 text-trainee-muted" strokeWidth={1.75} aria-hidden="true" />
                    <span>Profile</span>
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      logout();
                    }}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm text-trainee-ink hover:bg-trainee-primary-tint"
                  >
                    <LogOut className="h-4 w-4 text-trainee-muted" strokeWidth={1.75} aria-hidden="true" />
                    <span>Sign out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1140px] px-4 py-6 sm:px-6 lg:px-8">
          <div className="space-y-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
