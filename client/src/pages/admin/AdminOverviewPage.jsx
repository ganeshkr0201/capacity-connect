import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import {
  BookOpen,
  Image as ImageIcon,
  LifeBuoy,
  RefreshCw,
  UserCheck,
  Users,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell.jsx';
import { Button, Card, CardContent, Skeleton } from '@/components/ui';
import { useAuth } from '@/context/AuthContext.jsx';
import { apiClient } from '@/lib/api-client.js';
import { QUERY_KEYS } from '@/config/queryKeys.js';
import { ROUTES } from '@/config/routes.js';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';

function KpiCard({ label, value, hint, icon: Icon, to, isLoading }) {
  return (
    <Link
      to={to}
      className="group block rounded-[12px] border border-[#E3E8F0] bg-white p-5 shadow-xs transition-colors hover:border-[#233A8C]/40"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-ink-secondary">{label}</p>
        <span className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-[#EFF2F9] text-[#233A8C] transition-colors group-hover:bg-[#233A8C] group-hover:text-white">
          <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </span>
      </div>
      {isLoading ? (
        <Skeleton className="mt-3 h-8 w-16 rounded-[8px]" />
      ) : (
        <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums text-ink">{value}</p>
      )}
      {hint ? <p className="mt-1 text-xs text-ink-secondary">{hint}</p> : null}
    </Link>
  );
}

export function AdminOverviewPage() {
  useDocumentTitle('Admin Overview');
  const { user } = useAuth();

  const { data: stats, isLoading, isError, refetch } = useQuery({
    queryKey: QUERY_KEYS.adminOverview(user?.id),
    queryFn: async () => {
      const res = await apiClient.get('/admin/overview');
      return res.data?.data?.stats || {};
    },
  });

  const s = stats || {};

  return (
    <AppShell
      title="Admin Overview"
      subtitle="Monitor platform users, course publishing, support desk, and homepage banners."
    >
      {isError ? (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="flex flex-col items-start gap-3 p-6">
            <p className="text-sm font-medium text-red-800">
              Unable to load admin overview metrics.
            </p>
            <Button variant="secondary" size="sm" onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <KpiCard
              label="Trainees"
              value={s.traineesCount ?? 0}
              hint="Registered learner accounts"
              icon={Users}
              to={ROUTES.ADMIN_TRAINERS}
              isLoading={isLoading}
            />
            <KpiCard
              label="Active Trainers"
              value={s.trainersCount ?? 0}
              hint="Approved course authors"
              icon={UserCheck}
              to={ROUTES.ADMIN_TRAINERS}
              isLoading={isLoading}
            />
            <KpiCard
              label="Pending Approvals"
              value={s.pendingTrainersCount ?? 0}
              hint="Awaiting admin review"
              icon={UserCheck}
              to={ROUTES.ADMIN_TRAINERS}
              isLoading={isLoading}
            />
            <KpiCard
              label="Published Courses"
              value={s.publishedCoursesCount ?? 0}
              hint={`${s.totalCoursesCount ?? 0} total courses on platform`}
              icon={BookOpen}
              to={ROUTES.ADMIN_COURSES}
              isLoading={isLoading}
            />
            <KpiCard
              label="Open Support Tickets"
              value={s.openTicketsCount ?? 0}
              hint="Issues awaiting resolution"
              icon={LifeBuoy}
              to={ROUTES.ADMIN_TICKETS}
              isLoading={isLoading}
            />
            <KpiCard
              label="Active Banners"
              value={s.activeBannersCount ?? 0}
              hint="Live on homepage slideshow"
              icon={ImageIcon}
              to={ROUTES.ADMIN_BANNERS}
              isLoading={isLoading}
            />
          </div>

          <Card className="border-[#E3E8F0] shadow-xs">
            <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="text-left">
                <h2 className="text-base font-semibold text-ink">Quick Operations</h2>
                <p className="mt-0.5 text-sm text-ink-secondary">
                  Jump directly to trainer approvals, course moderation, support replies, or banner management.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link to={ROUTES.ADMIN_TRAINERS}>
                  <Button variant="secondary" size="sm">Trainers &amp; Users</Button>
                </Link>
                <Link to={ROUTES.ADMIN_COURSES}>
                  <Button variant="secondary" size="sm">Manage Courses</Button>
                </Link>
                <Link to={ROUTES.ADMIN_TICKETS}>
                  <Button variant="primary" size="sm">Support Desk</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </AppShell>
  );
}

export default AdminOverviewPage;
