import { useEffect, useState } from 'react';
import { Sidebar } from './Sidebar.jsx';
import { TopBar } from './TopBar.jsx';
import { useAuth } from '@/context/AuthContext.jsx';

export function computeProfileCompletion(user) {
  if (!user) return 0;
  if (typeof user?.completeness?.percentage === 'number') {
    return user.completeness.percentage;
  }
  const checks = [
    Boolean(user.photoUrl || user.photoObjectKey),
    Boolean(typeof user.headline === 'string' && user.headline.trim().length > 0),
    Boolean(typeof user.bio === 'string' && user.bio.trim().length >= 50),
    Array.isArray(user.skills) && user.skills.length >= 3,
    Array.isArray(user.languages) && user.languages.length >= 1,
    (Array.isArray(user.experience) && user.experience.length >= 1) ||
      (Array.isArray(user.education) && user.education.length >= 1),
  ];
  const filled = checks.filter(Boolean).length;
  return Math.round((filled / checks.length) * 100);
}

export function TraineeShell({
  streakDays = 0,
  profilePercent,
  rightRail = null,
  children,
}) {
  const { user } = useAuth();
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

  const computedPercent =
    typeof profilePercent === 'number' ? profilePercent : computeProfileCompletion(user);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="min-h-screen bg-page text-trainee-ink">
      <Sidebar
        desktopOpen={desktopSidebarOpen}
        drawerOpen={drawerOpen}
        onCloseDrawer={() => setDrawerOpen(false)}
      />

      <div className={desktopSidebarOpen ? 'lg:pl-64 transition-[padding] duration-200' : 'lg:pl-0 transition-[padding] duration-200'}>
        <TopBar
          streakDays={streakDays}
          profilePercent={computedPercent}
          sidebarOpen={desktopSidebarOpen}
          showCompactLogo={!isSidebarVisible}
          onToggleSidebar={() => setDesktopSidebarOpen((v) => !v)}
          onOpenDrawer={() => setDrawerOpen(true)}
        />

        <main className="mx-auto max-w-[1140px] px-4 py-6 sm:px-6 lg:px-8">
          {rightRail ? (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,810px)_260px]">
              <div className="min-w-0 max-w-[810px] space-y-6">{children}</div>
              <aside className="min-w-0 space-y-6">{rightRail}</aside>
            </div>
          ) : (
            <div className="mx-auto max-w-[810px] space-y-6">{children}</div>
          )}
        </main>
      </div>
    </div>
  );
}
