import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, ClipboardCheck, Star, Users } from 'lucide-react';
import { TrainerShell } from '@/components/trainer/TrainerShell.jsx';
import { Badge, Button, EmptyState, Skeleton } from '@/components/ui';
import { useAuth } from '@/context/AuthContext.jsx';
import { QUERY_KEYS } from '@/config/queryKeys.js';
import { ROUTES } from '@/config/routes.js';
import { apiClient } from '@/lib/api-client.js';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';

function StatCard({ label, value, icon: Icon, isLoading }) {
  return (
    <div className="rounded-[12px] border border-trainee-border bg-trainee-surface p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-trainee-muted">{label}</p>
        <span className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-trainee-primary-tint text-trainee-primary">
          <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </span>
      </div>
      {isLoading ? (
        <Skeleton className="mt-3 h-8 w-16 rounded-[8px]" />
      ) : (
        <p className="mt-2 text-2xl font-bold tracking-tight text-trainee-ink">{value}</p>
      )}
    </div>
  );
}

export function TrainerDashboardPage() {
  useDocumentTitle('Trainer Overview');
  const { user } = useAuth();
  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.email;

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: QUERY_KEYS.trainerOverview,
    queryFn: async () => {
      const res = await apiClient.get('/trainer/overview');
      return res.data?.data ?? null;
    },
  });

  const stats = data?.stats || {
    totalCourses: 0,
    publishedCourses: 0,
    enrolledTrainees: 0,
    submissionsToReview: 0,
    averageRating: 0,
  };
  const recentActivity = data?.recentActivity || [];

  return (
    <TrainerShell
      title={`Welcome, ${fullName}`}
      subtitle="Your trainer course authoring and review workspace."
    >
      {isError ? (
        <div className="rounded-[12px] border border-red-200 bg-red-50 p-5 text-sm text-red-800">
          <p>Unable to load trainer overview metrics.</p>
          <Button variant="secondary" size="sm" className="mt-3" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Courses"
            value={stats.totalCourses}
            icon={BookOpen}
            isLoading={isLoading}
          />
          <StatCard
            label="Enrolled Trainees"
            value={stats.enrolledTrainees}
            icon={Users}
            isLoading={isLoading}
          />
          <StatCard
            label="Submissions to Review"
            value={stats.submissionsToReview}
            icon={ClipboardCheck}
            isLoading={isLoading}
          />
          <StatCard
            label="Average Rating"
            value={stats.averageRating}
            icon={Star}
            isLoading={isLoading}
          />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {/* Recent Activity */}
        <section className="rounded-[12px] border border-trainee-border bg-trainee-surface p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-trainee-ink">Recent Activity</h2>
            <Link
              to={ROUTES.TRAINER_SUBMISSIONS}
              className="text-xs font-semibold text-trainee-primary hover:underline"
            >
              View submissions
            </Link>
          </div>
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-12 w-full rounded-[8px]" />
              <Skeleton className="h-12 w-full rounded-[8px]" />
            </div>
          ) : recentActivity.length === 0 ? (
            <EmptyState
              title="No recent activity yet"
              description="Trainee enrollments and assignment submissions will appear here."
            />
          ) : (
            <ul className="divide-y divide-trainee-border">
              {recentActivity.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-trainee-ink">{item.title}</p>
                    <p className="truncate text-xs text-trainee-muted">{item.subtitle}</p>
                  </div>
                  <span className="shrink-0 text-xs text-trainee-muted">
                    {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : ''}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Trainer Profile & Quick Actions (preserved existing features) */}
        <section className="space-y-4">
          <div className="rounded-[12px] border border-trainee-border bg-trainee-surface p-5">
            <h2 className="text-base font-bold text-trainee-ink">Trainer Profile</h2>
            <div className="mt-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-4">
                <span className="text-trainee-muted">Name</span>
                <span className="font-medium text-trainee-ink">{fullName}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-trainee-muted">Email</span>
                <span className="truncate font-medium text-trainee-ink">{user?.email}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-trainee-muted">Role</span>
                <Badge variant="primary">{user?.role}</Badge>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-trainee-muted">Approval Status</span>
                <Badge variant={user?.status}>{user?.status}</Badge>
              </div>
            </div>
          </div>

          <div className="rounded-[12px] border border-trainee-border bg-trainee-surface p-5">
            <h2 className="text-base font-bold text-trainee-ink">Course Authoring</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-trainee-muted">
              Create, publish, and manage your courses, modules, and competency frameworks.
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <Link to={ROUTES.TRAINER_COURSES}>
                <Button variant="primary" size="sm">
                  Open Course Studio
                </Button>
              </Link>
              <Link to={ROUTES.MANAGE_COMPETENCIES}>
                <Button variant="secondary" size="sm">
                  Manage Competencies
                </Button>
              </Link>
              <Link to={ROUTES.PROFILE}>
                <Button variant="ghost" size="sm">
                  Edit Profile
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </div>
    </TrainerShell>
  );
}

export default TrainerDashboardPage;
