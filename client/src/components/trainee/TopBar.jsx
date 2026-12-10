import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  Flame,
  Info,
  LogOut,
  Menu,
  PanelLeft,
  User,
} from 'lucide-react';
import { Logo } from '@/components/ui';
import { useAuth } from '@/context/AuthContext.jsx';
import { ROUTES } from '@/config/routes.js';

export function TopBar({
  streakDays = 0,
  profilePercent = 100,
  sidebarOpen = true,
  showCompactLogo = false,
  onToggleSidebar,
  onOpenDrawer,
}) {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [streakTipOpen, setStreakTipOpen] = useState(false);
  const menuRef = useRef(null);

  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.email;
  const initials = [user?.firstName?.[0], user?.lastName?.[0]]
    .filter(Boolean)
    .join('')
    .toUpperCase() || 'U';
  const clampedPercent = Math.max(0, Math.min(100, Math.round(profilePercent)));

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setStreakTipOpen(false);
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
    <header className="sticky top-0 z-20 grid h-20 grid-cols-[1fr_auto_1fr] items-center gap-3 border-b border-trainee-border bg-trainee-surface px-4 sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center justify-self-start gap-3 sm:gap-4">
        <button
          type="button"
          aria-label="Open navigation drawer"
          onClick={onOpenDrawer}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] text-trainee-muted hover:bg-slate-100 hover:text-trainee-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trainee-primary lg:hidden"
        >
          <Menu className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
        </button>
        {onToggleSidebar && (
          <button
            type="button"
            aria-label="Toggle sidebar"
            aria-expanded={sidebarOpen}
            onClick={onToggleSidebar}
            className="hidden min-h-[40px] min-w-[40px] items-center justify-center rounded-[8px] border border-trainee-border bg-trainee-surface text-trainee-muted hover:bg-slate-50 hover:text-trainee-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trainee-primary lg:inline-flex"
          >
            <PanelLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        )}
        {showCompactLogo && (
          <Logo variant="mark" height={34} to={ROUTES.HOME} />
        )}

        {/* Day streak */}
        <div
          aria-label={`${streakDays} day streak`}
          className="relative flex items-center gap-1.5 rounded-full border border-trainee-border bg-trainee-surface px-3 py-1.5 text-sm font-medium text-trainee-ink"
        >
          <Flame className="h-4 w-4 text-trainee-primary" strokeWidth={1.75} aria-hidden="true" />
          <span>{streakDays}</span>
          <span className="hidden sm:inline text-xs text-trainee-muted">day streak</span>
          <button
            type="button"
            aria-label="Streak info"
            onClick={() => setStreakTipOpen((v) => !v)}
            className="ml-0.5 inline-flex items-center justify-center rounded-full text-trainee-muted hover:text-trainee-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trainee-primary"
          >
            <Info className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          </button>
          {streakTipOpen && (
            <div
              role="tooltip"
              className="absolute left-0 top-full z-30 mt-2 w-56 rounded-[8px] border border-trainee-border bg-trainee-surface p-2.5 text-xs text-trainee-muted shadow-md"
            >
              Complete a lecture or practice question daily to keep your streak active.
            </div>
          )}
        </div>
      </div>

      {/* Profile completion prompt (centered regardless of sidebar state; hidden at 100%) */}
      <div
        data-testid="profile-completion-banner"
        className="justify-self-center"
      >
        {clampedPercent < 100 && (
          <div className="hidden md:flex items-center gap-3 rounded-[8px] border border-trainee-border bg-trainee-primary-tint px-3 py-1.5">
            <AlertTriangle
              className="h-4 w-4 shrink-0 text-red-600"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-trainee-ink">Please complete profile</span>
              <span className="text-xs font-semibold text-trainee-primary">{clampedPercent}%</span>
              <div
                className="h-1.5 w-20 overflow-hidden rounded-full bg-white"
                aria-hidden="true"
              >
                <div
                  className="h-full rounded-full bg-trainee-primary"
                  style={{ width: `${clampedPercent}%` }}
                />
              </div>
            </div>
            <Link
              to={ROUTES.PROFILE}
              aria-label="Complete profile"
              className="inline-flex h-6 w-6 items-center justify-center rounded-full text-trainee-primary hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trainee-primary"
            >
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>

      <div className="flex items-center justify-self-end gap-2 sm:gap-3">
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label="Account menu"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[8px] border border-trainee-border bg-trainee-surface px-2.5 py-1.5 text-sm font-medium text-trainee-ink hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trainee-primary"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-trainee-primary-tint text-xs font-semibold text-trainee-primary">
              {initials}
            </span>
            <span className="hidden max-w-[120px] truncate sm:inline">{fullName}</span>
            <ChevronDown className="h-4 w-4 text-trainee-muted" strokeWidth={1.75} aria-hidden="true" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-48 rounded-[12px] border border-trainee-border bg-trainee-surface py-1.5 shadow-md"
            >
              <Link
                to={ROUTES.PROFILE}
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-[40px] items-center gap-2 px-3.5 py-2 text-sm text-trainee-ink hover:bg-slate-50"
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
                className="flex min-h-[40px] w-full items-center gap-2 px-3.5 py-2 text-left text-sm text-red-700 hover:bg-red-50"
              >
                <LogOut className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
