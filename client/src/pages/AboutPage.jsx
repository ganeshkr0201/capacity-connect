import { useState } from 'react';
import { Award, BookOpen, CheckCircle2, Compass, Target } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar.jsx';
import { Footer } from '@/components/landing/Footer.jsx';
import { Logo } from '@/components/ui';
import { FOUNDERS, MISSION_PILLARS, outreachPhotos } from '@/config/about.js';
import { useAuth } from '@/context/AuthContext.jsx';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';

export function AboutPage() {
  useDocumentTitle('About Capacity Connect');
  const { user, status } = useAuth();
  const isAuthenticated = status === 'authenticated' && Boolean(user);
  const [failedFounders, setFailedFounders] = useState({});
  const [failedOutreach, setFailedOutreach] = useState({});

  return (
    <div className="min-h-screen overflow-x-hidden bg-page text-ink">
      <Navbar />

      <main>
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#0F254A] via-[#163164] to-[#233A8C] text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/5 blur-2xl"
          />
          <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
            <div className="max-w-3xl space-y-5 text-left">
              <div className="inline-flex items-center rounded-[10px] bg-white/95 px-3 py-1.5 shadow-sm">
                <Logo variant="full" height={28} />
              </div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-200">
                About Capacity Connect
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
                Structured technical learning built around verified skill mastery.
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-blue-100 sm:text-lg">
                Capacity Connect is a growing learning platform designed to help students and
                early-career engineers identify skill gaps, follow vetted study tracks, and earn
                verifiable credentials through honest, measurable progression.
              </p>
            </div>
          </div>
        </section>

        {/* Our Mission & Our Vision */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <article className="rounded-[16px] border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] bg-[#0F254A]/10 text-[#233A8C]">
                <Target className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-2xl font-bold tracking-tight text-[#0F254A]">Our Mission</h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
                To replace guesswork in self-paced learning with practical curriculum design, vetted
                study materials, strict 80%+ assessment standards, and verifiable digital
                certificates that reflect genuine competency.
              </p>
              <ul className="mt-5 space-y-3">
                {MISSION_PILLARS.map((pillar) => (
                  <li key={pillar.title} className="flex items-start gap-2.5 text-left">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#233A8C]"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-semibold text-ink">{pillar.title}</p>
                      <p className="text-xs leading-relaxed text-ink-secondary">
                        {pillar.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </article>

            <article className="flex flex-col justify-between rounded-[16px] border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
              <div>
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] bg-[#0F254A]/10 text-[#233A8C]">
                  <Compass className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                </div>
                <h2 className="mt-4 text-2xl font-bold tracking-tight text-[#0F254A]">
                  Our Vision
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
                  To democratize real competency-based learning across diverse backgrounds—bridging
                  foundational school-level education and community mentoring with modern software
                  and engineering career tracks.
                </p>
                <p className="mt-4 text-sm leading-relaxed text-ink-secondary">
                  We believe meaningful technical growth starts with strong fundamentals, accessible
                  guidance, and transparent assessments rather than inflated metrics.
                </p>
              </div>

              <div className="mt-6 rounded-[12px] border border-[#233A8C]/15 bg-[#0F254A]/[0.03] p-4">
                <div className="flex items-start gap-3">
                  <Award className="mt-0.5 h-5 w-5 shrink-0 text-[#233A8C]" aria-hidden="true" />
                  <div className="text-left">
                    <p className="text-sm font-semibold text-[#0F254A]">
                      Earned Through Mastery
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                      Every Capacity Connect certificate is unlocked only after completing required
                      lessons and passing the course assessment at 80% or higher.
                    </p>
                  </div>
                </div>
              </div>
            </article>
          </div>
        </section>

        {/* Our Founders */}
        <section className="border-y border-slate-200 bg-surface py-14">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl text-left">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#233A8C]">
                Leadership
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#0F254A] sm:text-3xl">
                Our Founders
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                Built by educators and engineers committed to practical, measurable skill growth.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
              {FOUNDERS.map((founder) => {
                const showFallback = !founder.src || Boolean(failedFounders[founder.id]);
                return (
                  <article
                    key={founder.id}
                    className="flex flex-col gap-5 rounded-[16px] border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-start"
                  >
                    <div className="shrink-0">
                      {showFallback ? (
                        <div
                          aria-label={founder.alt}
                          className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-[#0F254A] to-[#233A8C] text-2xl font-bold text-white shadow-sm"
                        >
                          {founder.initials}
                        </div>
                      ) : (
                        <img
                          src={founder.src}
                          alt={founder.alt}
                          onError={() =>
                            setFailedFounders((prev) => ({ ...prev, [founder.id]: true }))
                          }
                          className="h-24 w-24 rounded-full border-2 border-[#233A8C]/20 object-cover shadow-sm"
                        />
                      )}
                    </div>
                    <div className="min-w-0 text-left">
                      <h3 className="text-lg font-bold text-[#0F254A]">{founder.name}</h3>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#233A8C]">
                        {founder.role}
                      </p>
                      <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
                        {founder.bio}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Community Outreach & Early Learning Initiatives */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="max-w-2xl text-left">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#233A8C]">
              Grassroots Impact
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#0F254A] sm:text-3xl">
              Community Outreach &amp; Early Learning Initiatives
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
              Beyond digital engineering tracks, we spend time mentoring school students in
              foundational literacy, curiosity, and structured problem solving.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
            {outreachPhotos.map((photo) => {
              const showFallback = !photo.src || Boolean(failedOutreach[photo.id]);
              return (
                <figure
                  key={photo.id}
                  className="overflow-hidden rounded-[16px] border border-slate-200 bg-white shadow-sm"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100">
                    {showFallback ? (
                      <div
                        data-testid={`outreach-fallback-${photo.id}`}
                        className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#0F254A] via-[#1B336B] to-[#233A8C] p-6 text-center text-white"
                      >
                        <BookOpen className="h-8 w-8 text-blue-200" aria-hidden="true" />
                        <span className="text-sm font-medium text-blue-100">{photo.caption}</span>
                      </div>
                    ) : (
                      <img
                        src={photo.src}
                        alt={photo.alt}
                        onError={() =>
                          setFailedOutreach((prev) => ({ ...prev, [photo.id]: true }))
                        }
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <figcaption className="px-5 py-3.5 text-left text-sm font-medium text-ink">
                    {photo.caption}
                  </figcaption>
                </figure>
              );
            })}
          </div>
        </section>
      </main>

      <Footer isAuthenticated={isAuthenticated} userRole={user?.role} />
    </div>
  );
}

export default AboutPage;
