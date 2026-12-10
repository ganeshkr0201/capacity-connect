import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import {
  BookOpen,
  ChevronDown,
  GraduationCap,
  Image as ImageIcon,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  TrendingUp,
  User,
  UserCheck,
  X,
} from 'lucide-react';
import { Badge, Logo } from '@/components/ui';
import { useAuth } from '@/context/AuthContext.jsx';
import { NAV_ITEMS_BY_ROLE } from '@/config/navigation.js';
import { ROUTES } from '@/config/routes.js';
import { cn } from '@/lib/cn.js';

const ICON_MAP = {
  graduationCap: GraduationCap,
  bookOpen: BookOpen,
  userCheck: UserCheck,
  user: User,
  trendingUp: TrendingUp,
  image: ImageIcon,
  layoutDashboard: LayoutDashboard,
  lifeBuoy: LifeBuoy,
};

export function AppShell({ title, subtitle, children }) {
  const { user, logout, logoutAll } = useAuth();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const navItems = NAV_ITEMS_BY_ROLE[user?.role] || [];
  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.email;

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

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-6">
      <div>
        <div className="px-2">
          <Logo variant="full" height={40} to={ROUTES.HOME} />
        </div>

        <nav aria-label="Workspace" className="mt-8 space-y-1">
          {navItems.map((item) => {
            const Icon = ICON_MAP[item.icon] || GraduationCap;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setDrawerOpen(false)}
                className={cn(
                  'flex min-h-[44px] items-center gap-3 rounded-[8px] px-3 py-2 text-sm font-medium transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600',
                  active
                    ? 'bg-primary-50 text-primary-600'
                    : 'text-ink-secondary hover:bg-slate-50 hover:text-ink'
                )}
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-slate-200 pt-4 text-xs text-ink-secondary">
        <p className="font-medium text-ink capitalize">{user?.role} workspace</p>
        <p className="mt-0.5 truncate">{user?.email}</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface text-ink">
      {/* Desktop Sidebar */}
      <aside className="hidden border-r border-slate-200 lg:fixed lg:inset-y-0 lg:left-0 lg:block lg:w-64">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-ink/30"
            aria-hidden="true"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-64 border-r border-slate-200 bg-white shadow-lg">
            <div className="flex justify-end px-3 pt-3">
              <button
                type="button"
                aria-label="Close navigation drawer"
                onClick={() => setDrawerOpen(false)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] text-ink-secondary hover:bg-slate-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600"
              >
                <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation drawer"
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen(true)}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] text-ink-secondary hover:bg-slate-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 lg:hidden"
            >
              <Menu className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </button>
            <Logo variant="mark" height={36} to={ROUTES.HOME} className="lg:hidden" />
          </div>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              aria-label="Account menu"
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[8px] border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-ink hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600"
            >
              <span className="max-w-[140px] truncate sm:max-w-[200px]">{fullName}</span>
              <Badge variant="primary">{user?.role}</Badge>
              <ChevronDown className="h-4 w-4 text-ink-secondary" strokeWidth={1.75} aria-hidden="true" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-56 rounded-[12px] border border-slate-200 bg-white p-1.5 shadow-lg"
              >
                <div className="border-b border-slate-100 px-3 py-2">
                  <p className="truncate text-sm font-semibold text-ink">{fullName}</p>
                  <p className="truncate text-xs text-ink-secondary">{user?.email}</p>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  onClick={async () => {
                    setMenuOpen(false);
                    await logout();
                  }}
                  className="mt-1 flex min-h-[44px] w-full items-center gap-2 rounded-[8px] px-3 py-2 text-left text-sm text-ink hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600"
                >
                  <LogOut className="h-4 w-4 text-ink-secondary" strokeWidth={1.75} aria-hidden="true" />
                  <span>Sign out</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={async () => {
                    setMenuOpen(false);
                    await logoutAll();
                  }}
                  className="flex min-h-[44px] w-full items-center gap-2 rounded-[8px] px-3 py-2 text-left text-sm text-red-700 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                >
                  <LogOut className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>Sign out all devices</span>
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          {title && (
            <div className="mb-6">
              <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">{title}</h1>
              {subtitle && <p className="mt-1.5 text-sm text-ink-secondary">{subtitle}</p>}
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
