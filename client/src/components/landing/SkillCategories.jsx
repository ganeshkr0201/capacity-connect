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
import { ROLES } from '@shared/constants/roles';
import { ROUTES } from '@/config/routes.js';
import { SKILL_CATEGORIES } from '@/data/landing.js';
import { ScrollReveal } from './ScrollReveal.jsx';

const CATEGORY_ICONS = {
  BarChart3,
  MessageSquare,
  Compass,
  Laptop,
  Cpu,
  Briefcase,
};

export function SkillCategories({ isAuthenticated, userRole }) {
  const targetTo =
    isAuthenticated && userRole === ROLES.TRAINEE ? ROUTES.TRAINEE_OVERVIEW : ROUTES.LOGIN;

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
              Competencies mapped to roles and organizational standards.
            </p>
          </div>
        </ScrollReveal>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {SKILL_CATEGORIES.map((category, idx) => {
            const Icon = CATEGORY_ICONS[category.iconName] || BarChart3;

            return (
              <ScrollReveal key={category.id} delayMs={idx * 40}>
                <article className="group relative flex h-full min-h-[208px] flex-col justify-between overflow-hidden rounded-[14px] border border-slate-200 bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                  <div className="relative z-10 max-w-[68%]">
                    <h3 className="text-lg font-bold text-ink">{category.title}</h3>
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
                  </div>

                  <div className="relative z-10 mt-6">
                    <Link
                      to={targetTo}
                      className="inline-flex min-h-[44px] items-center gap-2.5 text-sm font-semibold text-ink transition-colors hover:text-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 rounded-[8px]"
                    >
                      <span>Explore Category</span>
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-ink transition-colors group-hover:bg-primary-600 group-hover:text-white">
                        <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                      </span>
                    </Link>
                  </div>

                  {/* Pastel right-side blob + icon illustration */}
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute -right-6 top-1/2 flex h-36 w-36 -translate-y-1/2 items-center justify-center rounded-full ${category.blobBg}`}
                  >
                    <Icon className="mr-4 h-10 w-10" strokeWidth={1.6} />
                  </div>
                </article>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
