import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Info, Newspaper } from 'lucide-react';
import { TraineeShell } from '@/components/trainee/TraineeShell.jsx';
import { ResumeCard } from '@/components/trainee/ResumeCard.jsx';
import { ProgressRing } from '@/components/trainee/ProgressRing.jsx';
import { ActivityCalendar } from '@/components/trainee/ActivityCalendar.jsx';
import { Button, EmptyState, Skeleton } from '@/components/ui';
import { apiClient } from '@/lib/api-client.js';
import { QUERY_KEYS } from '@/config/queryKeys.js';
import { ROUTES } from '@/config/routes.js';
import { Link } from 'react-router';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';

export function OverviewPage() {
  useDocumentTitle('Overview');
  const [bannerIndex, setBannerIndex] = useState(0);

  const {
    data: enrollments = [],
    isLoading: enrollmentsLoading,
    isError: enrollmentsError,
    refetch: refetchEnrollments,
  } = useQuery({
    queryKey: QUERY_KEYS.myEnrollments,
    queryFn: async () => {
      const res = await apiClient.get('/enrollments/me');
      return res.data?.data?.enrollments || [];
    },
  });

  const { data: meta, isLoading: metaLoading } = useQuery({
    queryKey: QUERY_KEYS.traineeOverviewMeta,
    queryFn: async () => {
      try {
        const res = await apiClient.get('/trainee/overview-meta');
        return res.data?.data || {};
      } catch {
        return {};
      }
    },
  });

  const banners = Array.isArray(meta?.banners) && meta.banners.length > 0
    ? meta.banners
    : [
        {
          id: 'default-1',
          title: 'Stay Consistent With Daily Practice',
          subtitle: 'Complete a module or quiz every day to build your competency streak.',
        },
      ];
  const activeBanner = banners[bannerIndex % banners.length];
  const latestEnrollment = enrollments[0] || null;
  const news = Array.isArray(meta?.news) ? meta.news : [];

  const rightRail = (
    <section className="rounded-[12px] border border-trainee-border bg-trainee-surface p-5">
      <h2 className="text-base font-bold text-trainee-ink">News Section</h2>
      {news.length === 0 ? (
        <div className="mt-4 flex flex-col items-center rounded-[8px] border border-dashed border-trainee-border bg-page p-6 text-center">
          <Newspaper className="h-8 w-8 text-trainee-muted" strokeWidth={1.5} aria-hidden="true" />
          <p className="mt-2 text-sm font-medium text-trainee-muted">No new Blogs / News</p>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {news.map((item) => (
            <li key={item.id} className="border-b border-trainee-border pb-3 last:border-b-0 last:pb-0">
              <p className="text-sm font-semibold text-trainee-ink">{item.title}</p>
              <p className="mt-1 text-xs text-trainee-muted">{item.summary}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  return (
    <TraineeShell streakDays={meta?.streakDays ?? 0} rightRail={rightRail}>
      {/* 1. Banner carousel with skeleton loading state */}
      {metaLoading ? (
        <Skeleton className="h-36 w-full rounded-[12px]" />
      ) : (
        <section
          aria-label="Announcements"
          className="relative overflow-hidden rounded-[12px] border border-trainee-border bg-gradient-to-r from-warm-wash via-trainee-primary-tint to-cool-wash p-6"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-1">
              <h1 className="text-xl font-bold tracking-tight text-trainee-ink">
                {activeBanner.title}
              </h1>
              <p className="text-sm text-trainee-muted">{activeBanner.subtitle}</p>
            </div>
            {banners.length > 1 && (
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Previous banner"
                  onClick={() =>
                    setBannerIndex((prev) => (prev - 1 + banners.length) % banners.length)
                  }
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-trainee-border bg-white text-trainee-ink hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trainee-primary"
                >
                  <ChevronLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Next banner"
                  onClick={() => setBannerIndex((prev) => (prev + 1) % banners.length)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-trainee-border bg-white text-trainee-ink hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trainee-primary"
                >
                  <ChevronRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 2. Resume Learning */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold tracking-tight text-trainee-ink">Resume Learning</h2>
        {enrollmentsLoading ? (
          <Skeleton className="h-28 w-full rounded-[12px]" />
        ) : enrollmentsError ? (
          <div className="rounded-[12px] border border-red-200 bg-red-50 p-5 text-center">
            <p className="text-sm text-red-800">Unable to load your active course.</p>
            <Button
              variant="secondary"
              size="sm"
              className="mt-3"
              onClick={() => refetchEnrollments()}
            >
              Retry
            </Button>
          </div>
        ) : latestEnrollment ? (
          <ResumeCard enrollment={latestEnrollment} />
        ) : (
          <EmptyState
            title="No active courses yet"
            description="Enroll in a course from Explore Courses to start tracking your progress."
            action={
              <Link to={ROUTES.TRAINEE_EXPLORE}>
                <Button size="sm" className="bg-trainee-primary hover:bg-trainee-primary-dark">
                  Explore Courses
                </Button>
              </Link>
            }
          />
        )}
      </section>

      {/* 3. Today's Progress + Monthly Progress */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-[12px] border border-trainee-border bg-trainee-surface p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-trainee-ink">Today&apos;s Progress</h2>
            <Info className="h-4 w-4 text-trainee-muted" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <div className="grid grid-cols-[1fr_1px_1fr] items-center gap-4 py-2">
            <div className="flex justify-center">
              <ProgressRing
                value={meta?.todayMinutesWatched ?? 0}
                max={60}
                size={76}
                strokeWidth={6}
                displayText={`${meta?.todayMinutesWatched ?? 0}`}
                label="Mins Video Watched"
              />
            </div>
            <div className="h-16 bg-trainee-border" aria-hidden="true" />
            <div className="flex justify-center">
              <ProgressRing
                value={meta?.todayQuestionsAttempted ?? 0}
                max={20}
                size={76}
                strokeWidth={6}
                color="success"
                displayText={`${meta?.todayQuestionsAttempted ?? 0}`}
                label="Questions Attempted"
              />
            </div>
          </div>
        </section>

        <section className="rounded-[12px] border border-trainee-border bg-trainee-surface p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-trainee-ink">Monthly Progress</h2>
            <Info className="h-4 w-4 text-trainee-muted" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <ActivityCalendar activeDates={meta?.activeDates || []} />
        </section>
      </div>
    </TraineeShell>
  );
}
export default OverviewPage;
