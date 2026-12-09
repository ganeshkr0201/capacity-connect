import { useEffect, useState } from 'react';
import { Sidebar } from './Sidebar.jsx';
import { TopBar } from './TopBar.jsx';
import { useAuth } from '@/context/AuthContext.jsx';

export function computeProfileCompletion(user) {
  if (!user) return 0;
  const fields = [user.firstName, user.lastName, user.email, user.organization, user.designation, user.bio];
  const filled = fields.filter((val) => typeof val === 'string' && val.trim().length > 0).length;
  return Math.round((filled / fields.length) * 100);
}

export function TraineeShell({
  streakDays = 0,
  profilePercent,
  rightRail = null,
  children,
}) {
  const { user } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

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
      <Sidebar drawerOpen={drawerOpen} onCloseDrawer={() => setDrawerOpen(false)} />

      <div className="lg:pl-64">
        <TopBar
          streakDays={streakDays}
          profilePercent={computedPercent}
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
