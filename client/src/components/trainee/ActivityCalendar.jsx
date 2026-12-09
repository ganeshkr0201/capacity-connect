import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/cn.js';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function toDateKey(year, month, day) {
  const m = String(month + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export function ActivityCalendar({ activeDates = [] }) {
  const now = new Date();
  const [cursor, setCursor] = useState({ year: now.getFullYear(), month: now.getMonth() });

  const activeSet = new Set(activeDates);
  const todayKey = toDateKey(now.getFullYear(), now.getMonth(), now.getDate());

  const firstDay = new Date(cursor.year, cursor.month, 1);
  // Convert JS Sunday=0..Saturday=6 to Monday-first 0..6
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();

  const monthLabel = firstDay.toLocaleString('en-US', { month: 'long', year: 'numeric' });

  const goPrev = () => {
    setCursor((prev) =>
      prev.month === 0 ? { year: prev.year - 1, month: 11 } : { year: prev.year, month: prev.month - 1 }
    );
  };

  const goNext = () => {
    setCursor((prev) =>
      prev.month === 11 ? { year: prev.year + 1, month: 0 } : { year: prev.year, month: prev.month + 1 }
    );
  };

  const cells = [];
  for (let i = 0; i < startOffset; i += 1) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(day);
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <span className="text-sm font-semibold text-trainee-ink">{monthLabel}</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Previous month"
            onClick={goPrev}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-trainee-border text-trainee-muted hover:bg-slate-50 hover:text-trainee-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trainee-primary"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Next month"
            onClick={goNext}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-trainee-border text-trainee-muted hover:bg-slate-50 hover:text-trainee-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trainee-primary"
          >
            <ChevronRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1.5 text-center">
        {WEEKDAYS.map((day) => (
          <span key={day} className="text-[11px] font-medium text-trainee-muted">
            {day}
          </span>
        ))}
        {cells.map((day, idx) => {
          if (day === null) {
            return <span key={`empty-${idx}`} className="h-8 w-8" />;
          }
          const key = toDateKey(cursor.year, cursor.month, day);
          const isHighlighted = activeSet.has(key) || key === todayKey;
          return (
            <div key={key} className="flex items-center justify-center">
              <span
                className={cn(
                  'inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium',
                  isHighlighted
                    ? 'border-2 border-solid border-emerald-600 bg-emerald-50 text-emerald-800'
                    : 'border border-dashed border-trainee-border text-trainee-muted'
                )}
              >
                {day}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
