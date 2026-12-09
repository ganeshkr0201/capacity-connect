import { cn } from '@/lib/cn.js';

export function SegmentedTabs({ tabs = [], value, onChange, ariaLabel = 'Tabs' }) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="inline-flex rounded-[8px] border border-trainee-border bg-page p-1"
    >
      {tabs.map((tab) => {
        const active = value === tab.value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.value)}
            className={cn(
              'min-h-[36px] rounded-[6px] px-4 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trainee-primary',
              active
                ? 'bg-trainee-primary text-white shadow-2xs'
                : 'text-trainee-muted hover:text-trainee-ink'
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
