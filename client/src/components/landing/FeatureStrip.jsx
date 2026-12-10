import { ClipboardCheck, Target, TrendingUp } from 'lucide-react';
import { FEATURE_HIGHLIGHTS } from '@/data/landing.js';
import { ScrollReveal } from './ScrollReveal.jsx';

const ICON_MAP = {
  ClipboardCheck,
  Target,
  TrendingUp,
};

export function FeatureStrip() {
  return (
    <section aria-label="Platform highlights" className="relative z-10 mx-auto -mt-8 max-w-6xl px-4 sm:px-6">
      <ScrollReveal>
        <div className="rounded-[16px] border border-slate-200 bg-white shadow-[0_12px_32px_-12px_rgba(27,31,42,0.12)]">
          <div className="grid grid-cols-1 divide-y divide-slate-200 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
            {FEATURE_HIGHLIGHTS.map((item, idx) => {
              const Icon = ICON_MAP[item.iconName] || ClipboardCheck;
              const tabletBorder =
                idx < 2 ? 'sm:border-b sm:border-slate-200 lg:border-b-0' : '';
              const tabletColBorder =
                idx % 2 === 0 ? 'sm:border-r sm:border-slate-200 lg:border-r-0' : '';

              return (
                <div
                  key={item.id}
                  className={`flex items-start gap-3.5 px-5 py-5 sm:px-6 ${tabletBorder} ${tabletColBorder}`}
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-slate-50">
                    {item.iconUrl ? (
                      <img
                        src={item.iconUrl}
                        alt=""
                        aria-hidden="true"
                        className="h-9 w-9 object-contain"
                      />
                    ) : (
                      <Icon className="h-5 w-5 text-primary-600" strokeWidth={1.75} aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-ink">{item.title}</h2>
                    <p className="mt-0.5 text-xs leading-relaxed text-ink-secondary">
                      {item.subtitle}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}
