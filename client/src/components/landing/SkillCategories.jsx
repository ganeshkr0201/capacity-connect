import { useState } from 'react';
import { Link } from 'react-router';
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Compass,
  Cpu,
  Laptop,
  MessageSquare,
} from 'lucide-react';
import {
  ROLES,
  formatCategoryTitle,
  isTrustedIconUrl,
  resolveCategoryIconUrl,
} from '@capacity-connect/shared';
import { ROUTES } from '@/config/routes.js';
import { Button, EmptyState, Skeleton } from '@/components/ui';
import { ScrollReveal } from './ScrollReveal.jsx';

const CATEGORY_STYLE_PALETTE = [
  { blobBg: 'bg-rose-50 text-rose-700', Icon: BarChart3 },
  { blobBg: 'bg-amber-50 text-amber-700', Icon: MessageSquare },
  { blobBg: 'bg-yellow-50 text-yellow-700', Icon: Compass },
  { blobBg: 'bg-sky-50 text-sky-700', Icon: Laptop },
  { blobBg: 'bg-indigo-50 text-indigo-700', Icon: Cpu },
  { blobBg: 'bg-emerald-50 text-emerald-700', Icon: Briefcase },
];

export function SkillCategories({
  categories = [],
  isLoading = false,
  isError = false,
  onRetry,
  isAuthenticated,
  userRole,
}) {
  const [failedIcons, setFailedIcons] = useState({});

  const resolveCategoryRoute = (categoryTitle) => {
    if (isAuthenticated && userRole === ROLES.TRAINEE) {
      return `${ROUTES.TRAINEE_EXPLORE}?category=${encodeURIComponent(categoryTitle)}`;
    }
    if (isAuthenticated && userRole === ROLES.TRAINER) {
      return ROUTES.TRAINER_COURSES;
    }
    return ROUTES.LOGIN;
  };

  return (
    <section
      id="skill-categories"
      className="border-t border-slate-200 bg-white py-16 lg:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <ScrollReveal>
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary-600">
              SKILL CATEGORIES
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Skills your team can build
            </h2>
            <p className="mt-3 text-base text-ink-secondary">
              Live skill categories derived directly from trainer-published courses.
            </p>
          </div>
        </ScrollReveal>

        {isLoading ? (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="rounded-[14px] border border-slate-200 bg-white p-6"
              >
                <Skeleton className="h-6 w-40" />
                <div className="mt-4 flex gap-2">
                  <Skeleton className="h-6 w-20 rounded-full" />
                  <Skeleton className="h-6 w-20 rounded-full" />
                </div>
                <Skeleton className="mt-8 h-5 w-32" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="mt-10 rounded-[14px] border border-slate-200 bg-surface p-6">
            <p className="text-sm font-medium text-ink">
              Unable to load live skill categories right now.
            </p>
            {onRetry && (
              <Button variant="secondary" size="sm" className="mt-3" onClick={onRetry}>
                Retry
              </Button>
            )}
          </div>
        ) : categories.length === 0 ? (
          <div className="mt-10">
            <EmptyState
              title="No trainer-published skill categories yet"
              description="As trainers publish courses and tag skills, those live categories will appear here automatically."
            />
          </div>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category, idx) => {
              const palette = CATEGORY_STYLE_PALETTE[idx % CATEGORY_STYLE_PALETTE.length];
              const Icon = palette.Icon;
              const displayTitle = formatCategoryTitle(category.title);
              const categoryKey = category.id || displayTitle;
              const candidateIcon = category.iconUrl || resolveCategoryIconUrl(displayTitle);
              const validIconUrl = isTrustedIconUrl(candidateIcon) ? candidateIcon : null;
              const hasFailed = Boolean(failedIcons[categoryKey]);

              return (
                <ScrollReveal key={categoryKey} delayMs={idx * 40}>
                  <article className="group relative flex h-full min-h-[208px] flex-col justify-between overflow-hidden rounded-[14px] border border-slate-200 bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                    <div className="relative z-10 max-w-[70%]">
                      <h3 className="text-lg font-bold text-ink">{displayTitle}</h3>
                      <p className="mt-1 text-xs font-medium text-ink-secondary">
                        {category.courseCount}{' '}
                        {category.courseCount === 1 ? 'Course' : 'Courses'}
                      </p>
                      {Array.isArray(category.chips) && category.chips.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {category.chips.map((chip) => (
                            <span
                              key={chip}
                              className="rounded-full border border-slate-200 bg-surface px-3 py-1 text-xs font-medium text-ink-secondary"
                            >
                              {chip}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="relative z-10 mt-6">
                      <Link
                        to={resolveCategoryRoute(category.title)}
                        className="inline-flex min-h-[44px] items-center gap-2.5 rounded-[8px] text-sm font-semibold text-ink transition-colors hover:text-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600"
                      >
                        <span>Explore Category</span>
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-ink transition-colors group-hover:bg-primary-600 group-hover:text-white">
                          <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                        </span>
                      </Link>
                    </div>

                    <div
                      className={`pointer-events-none absolute -right-6 top-1/2 flex h-36 w-36 -translate-y-1/2 items-center justify-center rounded-full ${palette.blobBg}`}
                    >
                      {validIconUrl && !hasFailed ? (
                        <img
                          src={validIconUrl}
                          alt={`${displayTitle} icon`}
                          onError={() =>
                            setFailedIcons((prev) => ({ ...prev, [categoryKey]: true }))
                          }
                          className="mr-4 h-14 w-14 object-contain"
                        />
                      ) : validIconUrl && hasFailed ? (
                        <span
                          aria-hidden="true"
                          className="mr-4 flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-base font-bold text-[#0F254A] shadow-2xs"
                        >
                          {displayTitle.charAt(0).toUpperCase()}
                        </span>
                      ) : (
                        <Icon className="mr-4 h-10 w-10" strokeWidth={1.6} aria-hidden="true" />
                      )}
                    </div>
                  </article>
                </ScrollReveal>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
