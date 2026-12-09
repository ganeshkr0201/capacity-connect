import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export function Carousel({ items = [], renderItem, ariaLabel = 'Carousel' }) {
  const trackRef = useRef(null);

  const scrollByAmount = (direction) => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(240, Math.round(el.clientWidth * 0.7));
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  if (!items || items.length === 0) return null;

  return (
    <div role="region" aria-label={ariaLabel} className="space-y-4">
      <div
        ref={trackRef}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 scrollbar-none"
      >
        {items.map((item, idx) => (
          <div
            key={item.id || item.name || idx}
            className="w-[78%] shrink-0 snap-start sm:w-[44%] lg:w-[22.5%]"
          >
            {renderItem(item, idx)}
          </div>
        ))}
      </div>

      <div className="flex items-center justify-center gap-2">
        <button
          type="button"
          aria-label={`Previous ${ariaLabel}`}
          onClick={() => scrollByAmount(-1)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-trainee-border bg-trainee-surface text-trainee-ink hover:bg-trainee-primary-tint hover:text-trainee-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trainee-primary"
        >
          <ChevronLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label={`Next ${ariaLabel}`}
          onClick={() => scrollByAmount(1)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-trainee-border bg-trainee-surface text-trainee-ink hover:bg-trainee-primary-tint hover:text-trainee-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trainee-primary"
        >
          <ChevronRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
