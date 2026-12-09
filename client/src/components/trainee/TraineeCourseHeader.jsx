import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ChevronDown, Gift, LogOut, Search, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { Logo } from '@/components/ui';
import { ROUTES } from '@/config/routes.js';
import { SITE } from '@/config/site.js';
import { useAuth } from '@/context/AuthContext.jsx';

const COURSE_MENUS = [
  { label: 'Free Courses', category: 'All' },
  { label: 'Online Courses', category: 'All' },
  { label: 'Offline Courses', category: 'All' },
  { label: 'Programs', category: 'All' },
];

export function TraineeCourseHeader() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [openMenu, setOpenMenu] = useState(null);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const initials =
    [user?.firstName?.[0], user?.lastName?.[0]].filter(Boolean).join('').toUpperCase() || 'U';

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(ROUTES.TRAINEE_EXPLORE);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-trainee-border bg-trainee-surface">
      <div className="mx-auto flex h-20 max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Logo variant="responsive" to={ROUTES.TRAINEE_OVERVIEW} />

          <nav aria-label="Course categories" className="hidden items-center gap-1 lg:flex">
            {COURSE_MENUS.map((menu) => {
              const isOpen = openMenu === menu.label;
              return (
                <div key={menu.label} className="relative">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenMenu(isOpen ? null : menu.label)}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-[8px] px-3 py-1.5 text-sm font-medium text-trainee-ink hover:bg-trainee-primary-tint hover:text-trainee-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trainee-primary"
                  >
                    <span>{menu.label}</span>
                    <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                  {isOpen && (
                    <div className="absolute left-0 top-full mt-1 w-48 rounded-[10px] border border-trainee-border bg-trainee-surface p-2 shadow-md">
                      <Link
                        to={ROUTES.TRAINEE_EXPLORE}
                        onClick={() => setOpenMenu(null)}
                        className="block rounded-[6px] px-3 py-2 text-sm text-trainee-ink hover:bg-trainee-primary-tint hover:text-trainee-primary"
                      >
                        Browse {menu.label}
                      </Link>
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => toast.success(`Share ${SITE.name} with peers to unlock referral perks.`)}
            className="hidden sm:inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] border border-trainee-border px-3 py-1.5 text-sm font-medium text-trainee-ink hover:bg-trainee-primary-tint hover:text-trainee-primary"
          >
            <Gift className="h-4 w-4 text-trainee-primary" strokeWidth={1.75} aria-hidden="true" />
            <span>Refer &amp; Earn</span>
          </button>

          <form onSubmit={handleSearch} className="relative hidden md:block">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-trainee-muted"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search courses"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search courses..."
              className="min-h-[40px] w-48 rounded-[8px] border border-trainee-border bg-page pl-9 pr-3 text-sm text-trainee-ink focus:border-trainee-primary focus:outline-none focus:ring-2 focus:ring-trainee-primary/20"
            />
          </form>

          <div className="relative">
            <button
              type="button"
              aria-label="Account menu"
              aria-expanded={avatarOpen}
              onClick={() => setAvatarOpen((v) => !v)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-trainee-border bg-trainee-primary-tint text-xs font-semibold text-trainee-primary"
            >
              {initials}
            </button>
            {avatarOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-44 rounded-[12px] border border-trainee-border bg-trainee-surface py-1.5 shadow-md"
              >
                <Link
                  to={ROUTES.PROFILE}
                  role="menuitem"
                  onClick={() => setAvatarOpen(false)}
                  className="flex items-center gap-2 px-3.5 py-2 text-sm text-trainee-ink hover:bg-slate-50"
                >
                  <User className="h-4 w-4 text-trainee-muted" strokeWidth={1.75} aria-hidden="true" />
                  <span>Profile</span>
                </Link>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setAvatarOpen(false);
                    logout();
                  }}
                  className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-sm text-red-700 hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
