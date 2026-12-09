import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui';
import { ROUTES } from '@/config/routes.js';
import { PLATFORM_STATS } from '@/data/landing.js';
import { ScrollReveal } from './ScrollReveal.jsx';

function StatCounterTile({ item, startCount }) {
  const prefersReduced =
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  const [displayValue, setDisplayValue] = useState(startCount ? item.target : 0);

  useEffect(() => {
    if (!startCount || prefersReduced) return undefined;

    let frameId = null;
    const durationMs = 900;
    const startTime = performance.now();

    const tick = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - (1 - progress) ** 3;
      setDisplayValue(Math.round(item.target * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => {
      if (frameId !== null) cancelAnimationFrame(frameId);
    };
  }, [startCount, prefersReduced, item.target]);

  const shownValue = prefersReduced ? item.target : displayValue;

  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl px-6 py-8 text-center ${item.tileBg}`}
    >
      <p className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
        {shownValue.toLocaleString()}
        {item.suffix}
      </p>
      <p className="mt-2 text-sm font-medium text-ink-secondary">{item.label}</p>
    </div>
  );
}

export function PlatformStats({ isAuthenticated, workspaceRoute }) {
  const sectionRef = useRef(null);
  const [inView, setInView] = useState(
    () => typeof IntersectionObserver === 'undefined'
  );

  useEffect(() => {
    if (inView || !sectionRef.current || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, [inView]);

  const ctaTo = isAuthenticated ? workspaceRoute : ROUTES.LOGIN;

  return (
    <section
      ref={sectionRef}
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
              Numbers that show how Capacity Connect closes skill gaps.
            </p>
          </div>
        </ScrollReveal>

        <ScrollReveal delayMs={80}>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PLATFORM_STATS.map((item) => (
              <StatCounterTile key={item.id} item={item} startCount={inView} />
            ))}
          </div>
        </ScrollReveal>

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
