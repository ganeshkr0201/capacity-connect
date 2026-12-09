import { Link } from 'react-router';
import { ROLES } from '@shared/constants/roles';
import { ROUTES } from '@/config/routes.js';
import { LEARNING_RESOURCES } from '@/data/landing.js';
import courseModulesImg from '@/assets/samples/course-modules.svg';
import resourceLibraryImg from '@/assets/samples/resource-library.svg';
import assessmentsReportsImg from '@/assets/samples/assessments-reports.svg';
import { ScrollReveal } from './ScrollReveal.jsx';

const SAMPLE_IMAGES = {
  courseModules: courseModulesImg,
  resourceLibrary: resourceLibraryImg,
  assessmentsReports: assessmentsReportsImg,
};

export function LearningResources({ isAuthenticated, userRole, workspaceRoute }) {
  const resolveLink = (item) => {
    if (!isAuthenticated) return ROUTES.LOGIN;
    if (item.trainerTarget && userRole === ROLES.TRAINER) {
      return ROUTES.TRAINER_COURSES;
    }
    return workspaceRoute;
  };

  return (
    <section
      id="learning-resources"
      className="border-t border-slate-200 bg-white py-16 lg:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <ScrollReveal>
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Learning Resources
            </h2>
            <p className="mt-3 text-base text-ink-secondary">
              Everything you need to close your skill gaps, in one place.
            </p>
          </div>
        </ScrollReveal>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {LEARNING_RESOURCES.map((item, idx) => (
            <ScrollReveal key={item.id} delayMs={idx * 60}>
              <article
                className={`group flex h-full flex-col justify-between rounded-2xl p-6 transition-shadow duration-200 hover:shadow-md ${item.cardBg}`}
              >
                <div>
                  <h3 className="text-xl font-bold text-ink">{item.title}</h3>
                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-secondary">
                    {item.description}
                  </p>
                </div>

                <div className="mt-6 flex flex-col items-center gap-4">
                  <img
                    src={SAMPLE_IMAGES[item.imageKey]}
                    alt={item.imageAlt}
                    width={260}
                    height={150}
                    loading="lazy"
                    decoding="async"
                    className="h-36 w-full object-contain"
                  />
                  <Link
                    to={resolveLink(item)}
                    className="inline-flex min-h-[40px] items-center justify-center rounded-[8px] bg-ink px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2"
                  >
                    Explore
                  </Link>
                </div>
              </article>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
