import { useEffect, useState } from 'react';

export function ProfileTabBar({ tabs = [], initialActiveId }) {
  const [activeId, setActiveId] = useState(() => {
    const hash = typeof window !== 'undefined' ? window.location.hash.replace('#', '') : '';
    if (hash && tabs.some((t) => t.id === hash)) {
      return hash;
    }
    return initialActiveId || tabs[0]?.id || 'about';
  });

  const effectiveActiveId = tabs.some((t) => t.id === activeId)
    ? activeId
    : tabs[0]?.id || 'about';

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      typeof IntersectionObserver === 'undefined' ||
      tabs.length === 0
    ) {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible?.target?.id) {
          setActiveId(visible.target.id);
        }
      },
      { rootMargin: '-25% 0px -65% 0px', threshold: 0.05 }
    );

    tabs.forEach((tab) => {
      const el = document.getElementById(tab.id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [tabs]);

  if (!tabs.length) return null;

  const handleClick = (e, id) => {
    setActiveId(id);
    const el = document.getElementById(id);
    if (el) {
      e.preventDefault();
      const prefersReduced =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
      if (typeof window !== 'undefined' && window.history?.replaceState) {
        window.history.replaceState(null, '', `#${id}`);
      }
    }
  };

  return (
    <div className="sticky top-16 z-20 border-b border-[#E3E8F0] bg-[#FDFDFD]/95 backdrop-blur">
      <div className="relative mx-auto max-w-[1060px] px-4 sm:px-6 lg:px-8">
        <nav
          aria-label="Profile sections"
          className="flex gap-6 overflow-x-auto no-scrollbar"
        >
          {tabs.map((tab) => {
            const isActive = effectiveActiveId === tab.id;
            return (
              <a
                key={tab.id}
                href={`#${tab.id}`}
                aria-current={isActive ? 'location' : undefined}
                onClick={(e) => handleClick(e, tab.id)}
                className={`whitespace-nowrap border-b-2 py-3.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#283987] ${
                  isActive
                    ? 'border-[#283987] text-[#283987]'
                    : 'border-transparent text-[#5C6271] hover:text-[#1C1F29]'
                }`}
              >
                {tab.label}
              </a>
            );
          })}
        </nav>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[#FDFDFD] to-transparent sm:hidden"
        />
      </div>
    </div>
  );
}
