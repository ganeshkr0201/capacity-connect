import { Link } from 'react-router';
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  GraduationCap,
  HelpCircle,
  ShieldCheck,
  TrendingUp,
  Users,
} from 'lucide-react';
import { ROLES } from '@shared/constants/roles';
import { Navbar } from '@/components/layout/Navbar.jsx';
import { FeatureStrip } from '@/components/landing/FeatureStrip.jsx';
import { SkillCategories } from '@/components/landing/SkillCategories.jsx';
import { PlatformStats } from '@/components/landing/PlatformStats.jsx';
import { LearningResources } from '@/components/landing/LearningResources.jsx';
import { Footer } from '@/components/landing/Footer.jsx';
import { ScrollProgressBar } from '@/components/landing/ScrollProgressBar.jsx';
import { ScrollReveal } from '@/components/landing/ScrollReveal.jsx';
import { CrowdHero, Card, CardContent } from '@/components/ui';
import { useAuth } from '@/context/AuthContext.jsx';
import { SITE } from '@/config/site.js';
import { ROUTES, getRoleHomeRoute } from '@/config/routes.js';
import { ROLE_ENHANCEMENTS } from '@/data/landing.js';
import { useSeo } from '@/hooks/useSeo.js';
import { StructuredData } from '@/components/seo/StructuredData.jsx';

const ROLE_CARDS = [
  {
    role: ROLES.TRAINEE,
    title: 'Trainee',
    benefit: 'Discover skill gaps through assessments and follow targeted learning modules.',
    cta: 'Join as Trainee',
    to: ROUTES.REGISTER,
    icon: GraduationCap,
  },
  {
    role: ROLES.TRAINER,
    title: 'Trainer',
    benefit: 'Author structured courses, upload resources, and track learner progress.',
    cta: 'Apply as Trainer',
    to: ROUTES.REGISTER,
    icon: Users,
  },
  {
    role: ROLES.ADMIN,
    title: 'Admin',
    benefit: 'Review trainer applications, manage platform access, and oversee governance.',
    cta: 'Admin Sign in',
    to: ROUTES.LOGIN,
    icon: ShieldCheck,
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Assess',
    description:
      'Complete baseline competency checks mapped to your role and organizational standards.',
    icon: ClipboardCheck,
  },
  {
    step: '02',
    title: 'Learn',
    description:
      'Follow focused course modules and resources recommended specifically for your open gaps.',
    icon: BookOpen,
  },
  {
    step: '03',
    title: 'Reassess',
    description:
      'Verify mastery with follow-up evaluations and track measurable progression over time.',
    icon: TrendingUp,
  },
];

export function HomePage() {
  useSeo({
    title: '',
    description:
      'Capacity Connect maps team competencies, identifies skill gaps through structured assessments, and recommends targeted courses to close them.',
    canonicalPath: '/',
    robots: 'index, follow',
  });
  const { user, status, logout } = useAuth();
  const isAuthenticated = status === 'authenticated' && !!user;
  const workspaceRoute = isAuthenticated ? getRoleHomeRoute(user.role) : ROUTES.REGISTER;

  return (
    <div className="min-h-screen bg-surface text-ink">
      <StructuredData />
      <Navbar />
      <ScrollProgressBar />

      <main>
        {/* 1. Hero (UNCHANGED) */}
        <div className="overflow-x-hidden">
          <CrowdHero
            primaryCtaLabel={isAuthenticated ? 'Go to workspace' : 'Get started'}
            primaryCtaTo={isAuthenticated ? workspaceRoute : ROUTES.REGISTER}
          />
        </div>

        {/* 2. Feature Highlights Strip */}
        <FeatureStrip />

        {/* 3. Choose Your Role (enhanced) */}
        <section id="roles" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
          <ScrollReveal>
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary-600">
                Platform Access
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                Choose your role
              </h2>
              <p className="mt-3 text-base text-ink-secondary">
                Every participant gets a focused workspace built around their responsibilities.
              </p>
            </div>
          </ScrollReveal>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {ROLE_CARDS.map((item, idx) => {
              const Icon = item.icon;
              const isCurrentRole = isAuthenticated && user.role === item.role;
              const isOtherRole = isAuthenticated && user.role !== item.role;
              const enhancement = ROLE_ENHANCEMENTS[item.role];

              return (
                <ScrollReveal key={item.title} delayMs={idx * 60}>
                  <Card className="relative flex h-full flex-col justify-between overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute -right-5 -top-5 flex h-24 w-24 items-center justify-center rounded-full ${enhancement?.blobBg || 'bg-primary-50 text-primary-600'}`}
                    >
                      <Icon className="mr-2 mt-2 h-8 w-8 opacity-80" strokeWidth={1.6} />
                    </div>

                    <CardContent className="relative z-10 pt-6">
                      <div className="flex h-11 w-11 items-center justify-center rounded-[8px] bg-primary-50 text-primary-600">
                        <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                      </div>
                      <h3 className="mt-4 text-lg font-semibold text-ink">{item.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                        {item.benefit}
                      </p>

                      {enhancement?.chips?.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {enhancement.chips.map((chip) => (
                            <span
                              key={chip}
                              className="rounded-full border border-slate-200 bg-surface px-2.5 py-0.5 text-xs font-medium text-ink-secondary"
                            >
                              {chip}
                            </span>
                          ))}
                        </div>
                      )}
                    </CardContent>

                    <div className="relative z-10 px-6 pb-6 pt-2">
                      {isOtherRole ? (
                        <span className="inline-flex min-h-[44px] items-center text-sm font-medium text-ink-secondary">
                          Signed in as {user.role}
                        </span>
                      ) : (
                        <Link
                          to={isCurrentRole ? workspaceRoute : item.to}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[8px] text-sm font-semibold text-primary-600 transition-colors hover:text-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600"
                        >
                          <span>{isCurrentRole ? 'Open your workspace' : item.cta}</span>
                          <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                        </Link>
                      )}
                    </div>
                  </Card>
                </ScrollReveal>
              );
            })}
          </div>
        </section>

        {/* 4. Skill Categories */}
        <SkillCategories isAuthenticated={isAuthenticated} userRole={user?.role} />

        {/* 5. Platform in Numbers */}
        <PlatformStats isAuthenticated={isAuthenticated} workspaceRoute={workspaceRoute} />

        {/* 6. Learning Resources */}
        <LearningResources
          isAuthenticated={isAuthenticated}
          userRole={user?.role}
          workspaceRoute={workspaceRoute}
        />

        {/* 7. How It Works (existing unchanged content) */}
        <section
          id="how-it-works"
          className="border-t border-slate-200 bg-white py-16 lg:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-accent-600">
                Learning Cycle
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                How it works
              </h2>
              <p className="mt-3 text-base text-ink-secondary">
                A clear, repeatable loop from initial skill mapping to verified proficiency.
              </p>
            </div>

            <div className="mt-10 grid gap-8 md:grid-cols-3">
              {HOW_IT_WORKS_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-[12px] border border-slate-200 bg-surface p-6"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-[8px] bg-primary-600 text-white">
                        <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                      </div>
                      <span className="text-sm font-semibold text-ink-secondary">
                        Step {item.step}
                      </span>
                    </div>
                    <h3 className="mt-5 text-lg font-semibold text-ink">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* 8. Simplified Footer */}
      <Footer
        isAuthenticated={isAuthenticated}
        workspaceRoute={workspaceRoute}
        onSignOut={logout}
      />

      {/* Floating Help Button */}
      <a
        href={SITE.supportEmail ? `mailto:${SITE.supportEmail}` : ROUTES.LOGIN}
        aria-label="Email support"
        title="Contact support"
        className="fixed bottom-5 right-5 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-primary-600 text-white shadow-lg transition-transform hover:scale-105 hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2"
      >
        <HelpCircle className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
      </a>
    </div>
  );
}
