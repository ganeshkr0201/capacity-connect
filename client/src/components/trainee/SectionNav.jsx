import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { cn } from '@/lib/cn.js';

export const COURSE_NAV_SECTIONS = [
  { id: 'overview', label: 'Overview' },
  { id: 'offerings', label: 'Offerings' },
  { id: 'certifications', label: 'Certifications' },
  { id: 'testimonial', label: 'Testimonial' },
  { id: 'faqs', label: 'FAQs' },
];

export function SectionNav({
  visible = true,
  visibleSectionIds,
  isEnrolled = false,
  onAction,
}) {
  const [activeId, setActiveId] = useState('overview');

  const sections = visibleSectionIds
    ? COURSE_NAV_SECTIONS.filter((sec) => visibleSectionIds.includes(sec.id))
    : COURSE_NAV_SECTIONS;

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        }
      },
      { rootMargin: '-25% 0px -60% 0px', threshold: 0.05 }
    );

    for (const { id } of sections) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [sections]);

  if (!visible) return null;

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    setActiveId(id);
  };

  const scrollToTop = () => {
    if (typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3 z-30 flex justify-center px-3">
      <nav
        aria-label="Page sections"
        className="pointer-events-auto flex max-w-full items-center gap-1.5 overflow-x-auto rounded-full border border-white/15 bg-trainee-ink px-3 py-2 text-white shadow-xl"
      >
        <button
          type="button"
          aria-label="Scroll to top"
          onClick={scrollToTop}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <ArrowUp className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </button>

        {sections.map((sec) => {
          const active = activeId === sec.id;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => scrollToSection(sec.id)}
              className={cn(
                'shrink-0 rounded-full px-3 py-1 text-xs font-medium text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
                active
                  ? 'border border-trainee-primary-tint bg-white/10'
                  : 'border border-transparent text-white/80 hover:text-white'
              )}
            >
              {sec.label}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onAction?.()}
          className="ml-1 shrink-0 rounded-full bg-trainee-primary px-4 py-1.5 text-xs font-semibold text-white hover:bg-trainee-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          {isEnrolled ? 'Continue Learning' : 'Start Learning'}
        </button>
      </nav>
    </div>
  );
}
