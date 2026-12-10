import { Link, useLocation } from 'react-router';
import { BookOpen, Compass, LayoutDashboard, LifeBuoy, X } from 'lucide-react';
import { Logo } from '@/components/ui';
import { ROUTES } from '@/config/routes.js';
import { cn } from '@/lib/cn.js';

export const TRAINEE_SIDEBAR_ITEMS = [
  { label: 'Explore Courses', to: ROUTES.TRAINEE_EXPLORE, icon: Compass },
  { label: 'Overview', to: ROUTES.TRAINEE_OVERVIEW, icon: LayoutDashboard },
  { label: 'My Courses', to: ROUTES.TRAINEE_MY_COURSES, icon: BookOpen },
  { label: 'Support', to: ROUTES.TRAINEE_SUPPORT, icon: LifeBuoy },
];

function SidebarContent({ onNavigate }) {
  const location = useLocation();

  return (
    <div className="flex h-full flex-col justify-between bg-trainee-surface px-4 py-6">
      <div>
        <div className="px-2">
          <Logo variant="full" height={40} to={ROUTES.HOME} />
        </div>

        <nav aria-label="Trainee navigation" className="mt-8 space-y-1.5">
          {TRAINEE_SIDEBAR_ITEMS.map(({ label, to, icon: Icon }) => {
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

export function Sidebar({ desktopOpen = true, drawerOpen, onCloseDrawer }) {
  return (
    <>
      {desktopOpen && (
        <aside className="hidden border-r border-trainee-border bg-trainee-surface lg:fixed lg:inset-y-0 lg:left-0 lg:block lg:w-64">
          <SidebarContent />
        </aside>
      )}

      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-trainee-ink/30"
            aria-hidden="true"
            onClick={onCloseDrawer}
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-64 border-r border-trainee-border bg-trainee-surface shadow-lg">
            <div className="flex justify-end px-3 pt-3">
              <button
                type="button"
                aria-label="Close navigation drawer"
                onClick={onCloseDrawer}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] text-trainee-muted hover:bg-slate-100 hover:text-trainee-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trainee-primary"
              >
                <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
            <SidebarContent onNavigate={onCloseDrawer} />
          </aside>
        </div>
      )}
    </>
  );
}
