import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Calendar, Headphones, Mail, Phone } from 'lucide-react';
import { TraineeShell } from '@/components/trainee/TraineeShell.jsx';
import { ResumeCard } from '@/components/trainee/ResumeCard.jsx';
import { Button, EmptyState, Input, Skeleton } from '@/components/ui';
import { apiClient } from '@/lib/api-client.js';
import { QUERY_KEYS } from '@/config/queryKeys.js';
import { ROUTES } from '@/config/routes.js';
import { SITE } from '@/config/site.js';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';
import { useTraineeStreak } from '@/hooks/useTraineeStreak.js';
import { useAuth } from '@/context/AuthContext.jsx';
import { cn } from '@/lib/cn.js';

export function MyCoursesPage() {
  useDocumentTitle('My Courses');
  const { user } = useAuth();
  const streakDays = useTraineeStreak();
  const [filter, setFilter] = useState('all');
  const [callbackOpen, setCallbackOpen] = useState(false);
  const [phone, setPhone] = useState('');

  const {
    data: enrollments = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: QUERY_KEYS.myEnrollments(user?.id),
    queryFn: async () => {
      const res = await apiClient.get('/enrollments/me');
      return res.data?.data?.enrollments || [];
    },
  });

  const { data: upcomingEvents = [] } = useQuery({
    queryKey: QUERY_KEYS.traineeUpcomingEvents(user?.id),
    queryFn: async () => {
      try {
        const res = await apiClient.get('/trainee/events/upcoming');
        return res.data?.data?.events || [];
      } catch {
        return [];
      }
    },
  });

  const callbackMutation = useMutation({
    mutationFn: (payload) => apiClient.post('/trainee/callbacks', payload),
    onSuccess: () => {
      toast.success('Callback requested. Our team will reach out shortly.');
      setCallbackOpen(false);
      setPhone('');
    },
    onError: () => toast.error('Unable to submit callback request.'),
  });

  const filteredEnrollments = useMemo(() => {
    if (filter === 'in_progress') {
      return enrollments.filter((e) => e.status !== 'completed' && (e.progressPercent ?? 0) < 100);
    }
    return enrollments;
  }, [enrollments, filter]);

  const rightRail = (
    <section className="rounded-[12px] border border-trainee-border bg-trainee-surface p-5">
      <h2 className="text-base font-bold text-trainee-ink">Upcoming Events</h2>
      {upcomingEvents.length === 0 ? (
        <div className="mt-4 flex flex-col items-center rounded-[8px] border border-dashed border-trainee-border bg-page p-5 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-trainee-primary-tint text-trainee-primary">
            <Calendar className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
          </div>
          <p className="mt-3 text-xs leading-relaxed text-trainee-muted">
            Enroll in a course or masterclass to view upcoming classes
          </p>
          <Link
            to={ROUTES.TRAINEE_SUPPORT}
            className="mt-3 text-xs font-semibold text-trainee-primary hover:underline"
          >
            Connect To Counsellor
          </Link>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {upcomingEvents.map((ev) => (
            <li key={ev.id} className="rounded-[8px] border border-trainee-border p-3 text-xs">
              <p className="font-semibold text-trainee-ink">{ev.title}</p>
              <p className="mt-1 text-trainee-muted">
                {ev.dateLabel} · {ev.timeLabel}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  return (
    <TraineeShell streakDays={streakDays} rightRail={rightRail}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold tracking-tight text-trainee-ink">My Courses</h1>
        <div className="flex items-center gap-2">
          {[
            { key: 'all', label: 'All' },
            { key: 'in_progress', label: 'In Progress' },
          ].map((pill) => {
            const active = filter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => setFilter(pill.key)}
                className={cn(
                  'min-h-[36px] rounded-full px-4 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trainee-primary',
                  active
                    ? 'bg-trainee-ink text-white'
                    : 'border border-trainee-border bg-trainee-surface text-trainee-muted hover:text-trainee-ink'
                )}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-28 w-full rounded-[12px]" />
          <Skeleton className="h-28 w-full rounded-[12px]" />
        </div>
      ) : isError ? (
        <div className="rounded-[12px] border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-sm text-red-800">Unable to load your courses right now.</p>
          <Button variant="secondary" size="sm" className="mt-3" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : filteredEnrollments.length === 0 ? (
        <EmptyState
          title="No courses in this view"
          description="Explore available courses and enroll to begin learning."
          action={
            <Link to={ROUTES.TRAINEE_EXPLORE}>
              <Button size="sm" className="bg-trainee-primary hover:bg-trainee-primary-dark">
                Explore Courses
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {filteredEnrollments.map((enrollment) => (
            <ResumeCard key={enrollment.id} enrollment={enrollment} />
          ))}
        </div>
      )}

      {/* Need assistance? card */}
      <section
        className="rounded-[12px] border border-trainee-border bg-trainee-surface p-6"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(227,232,240,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(227,232,240,0.28) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      >
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-trainee-ink">Need assistance?</h2>
            <p className="max-w-md text-sm text-trainee-muted">
              Have questions about course schedules, assessments, or learning paths? Connect with
              our academic support team.
            </p>
            <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-trainee-ink">
              <span className="inline-flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 text-trainee-primary" strokeWidth={1.75} aria-hidden="true" />
                <a
                  href={SITE.supportPhoneHref}
                  className="hover:text-trainee-primary hover:underline"
                >
                  {SITE.supportPhone}
                </a>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-trainee-primary" strokeWidth={1.75} aria-hidden="true" />
                <a
                  href={`mailto:${SITE.supportEmail || 'support@capacityconnect.in'}`}
                  className="hover:text-trainee-primary hover:underline"
                >
                  {SITE.supportEmail || 'support@capacityconnect.in'}
                </a>
              </span>
            </div>
            <div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setCallbackOpen((v) => !v)}
                className="border-trainee-primary text-trainee-primary hover:bg-trainee-primary-tint"
              >
                Request A Callback
              </Button>
            </div>
          </div>

          <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-[12px] border border-trainee-border bg-white text-trainee-ink">
            <Headphones className="h-10 w-10 text-trainee-primary" strokeWidth={1.5} aria-hidden="true" />
          </div>
        </div>

        {callbackOpen && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              callbackMutation.mutate({ phone });
            }}
            className="mt-4 flex flex-col gap-2 border-t border-trainee-border pt-4 sm:flex-row"
          >
            <div className="flex-1">
              <Input
                id="assistance-phone"
                placeholder="Enter your phone number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>
            <Button
              type="submit"
              size="sm"
              isLoading={callbackMutation.isPending}
              className="bg-trainee-primary hover:bg-trainee-primary-dark"
            >
              Submit
            </Button>
          </form>
        )}
      </section>
    </TraineeShell>
  );
}
export default MyCoursesPage;
