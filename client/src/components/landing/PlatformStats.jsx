import { Link } from 'react-router';
import { Button, Skeleton } from '@/components/ui';
import { ROUTES } from '@/config/routes.js';
import { ScrollReveal } from './ScrollReveal.jsx';

export function PlatformStats({
  metrics,
  isLoading = false,
  isError = false,
  onRetry,
  isAuthenticated,
  workspaceRoute,
}) {
  const ctaTo = isAuthenticated ? workspaceRoute : ROUTES.LOGIN;

  const statTiles = [
    {
      id: 'courses',
      value: metrics?.coursesCount ?? 0,
      label: 'Published Courses',
      tileBg: 'bg-[#FDECEF]',
    },
    {
      id: 'assessments',
      value: metrics?.assessmentsCount ?? 0,
      label: 'Assessments',
      tileBg: 'bg-[#EAF8FB]',
    },
    {
      id: 'enrolled-users',
      value: metrics?.enrolledUsersCount ?? 0,
      label: 'Enrolled Users',
      tileBg: 'bg-[#F1ECFC]',
    },
    {
      id: 'skills-mapped',
      value: metrics?.skillsCount ?? 0,
      label: 'Skills Mapped',
      tileBg: 'bg-[#FFF3E6]',
    },
  ];

  return (
    <section
      id="platform-stats"
      className="border-t border-slate-200 bg-surface py-16 lg:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <ScrollReveal>
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Built to measure real progress
            </h2>
            <p className="mt-3 text-base text-ink-secondary">
              Real-time platform metrics updated as courses, assessments, and enrollments grow.
            </p>
          </div>
        </ScrollReveal>

        {isLoading ? (
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-8"
              >
                <Skeleton className="h-9 w-16" />
                <Skeleton className="mt-3 h-4 w-28" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 text-center">
            <p className="text-sm font-medium text-ink">
              Unable to load live platform metrics right now.
            </p>
            {onRetry && (
              <Button variant="secondary" size="sm" className="mt-3" onClick={onRetry}>
                Retry
              </Button>
            )}
          </div>
        ) : (
          <ScrollReveal delayMs={80}>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {statTiles.map((item) => (
                <div
                  key={item.id}
                  className={`flex flex-col items-center justify-center rounded-2xl px-6 py-8 text-center ${item.tileBg}`}
                >
                  <p className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                    {Number(item.value).toLocaleString()}
                  </p>
                  <p className="mt-2 text-sm font-medium text-ink-secondary">{item.label}</p>
                </div>
              ))}
            </div>
          </ScrollReveal>
        )}

        <div className="mt-10 flex justify-center">
          <Link to={ctaTo}>
            <Button variant="primary" size="lg">
              Get Started
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
