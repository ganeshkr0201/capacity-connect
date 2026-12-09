import { useState } from 'react';
import { ChevronRight, Lock, PlayCircle } from 'lucide-react';
import { cn } from '@/lib/cn.js';

export function CurriculumExplorer({ phases = [], isEnrolled = false }) {
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [moduleIdx, setModuleIdx] = useState(0);

  if (!phases || phases.length === 0) return null;

  const activePhase = phases[phaseIdx] || phases[0];
  const modules = activePhase?.modules || [];
  const activeModule = modules[moduleIdx] || modules[0] || null;
  const lectures = activeModule?.lectures || [];

  const handlePhaseSelect = (idx) => {
    setPhaseIdx(idx);
    setModuleIdx(0);
  };

  return (
    <div className="space-y-6">
      {/* Phase tabs */}
      <div
        role="tablist"
        aria-label="Curriculum phases"
        className="flex gap-2 overflow-x-auto pb-1"
      >
        {phases.map((phase, idx) => {
          const active = idx === phaseIdx;
          return (
            <button
              key={phase.id || phase.title}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handlePhaseSelect(idx)}
              className={cn(
                'shrink-0 rounded-[8px] px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trainee-primary',
                active
                  ? 'bg-trainee-primary text-white'
                  : 'border border-trainee-border bg-trainee-surface text-trainee-muted hover:text-trainee-ink'
              )}
            >
              {phase.title}
            </button>
          );
        })}
      </div>

      {/* Left modules + Right lectures */}
      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        <div className="space-y-2">
          {modules.map((mod, idx) => {
            const active = idx === moduleIdx;
            return (
              <button
                key={mod.id || mod.title}
                type="button"
                onClick={() => setModuleIdx(idx)}
                className={cn(
                  'flex w-full items-center justify-between gap-3 rounded-[8px] border bg-trainee-surface px-4 py-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trainee-primary',
                  active
                    ? 'border-trainee-border border-l-4 border-l-trainee-primary bg-trainee-primary-tint/50 text-trainee-primary'
                    : 'border-trainee-border text-trainee-ink hover:bg-slate-50'
                )}
              >
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-trainee-muted">
                    Module {idx + 1}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold">{mod.title}</p>
                </div>
                <ChevronRight
                  className={cn(
                    'h-4 w-4 shrink-0',
                    active ? 'text-trainee-primary' : 'text-trainee-muted'
                  )}
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>

        <div className="rounded-[12px] border border-trainee-border bg-trainee-surface p-5">
          <h3 className="text-base font-bold text-trainee-ink">
            {activeModule?.title || 'Lectures'}
          </h3>
          {lectures.length === 0 ? (
            <p className="mt-3 text-sm text-trainee-muted">
              Lectures for this module will be published soon.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-trainee-border">
              {lectures.map((lec, idx) => (
                <li
                  key={lec.id || lec._id || lec.title}
                  className="flex items-center justify-between gap-3 py-3 text-sm"
                >
                  <span className="font-medium text-trainee-ink">
                    <span className="mr-1.5 text-trainee-muted">{idx + 1}.</span>
                    <span>{lec.title}</span>
                  </span>
                  {isEnrolled ? (
                    <PlayCircle
                      className="h-4 w-4 shrink-0 text-emerald-600"
                      strokeWidth={1.75}
                      aria-label="Unlocked"
                    />
                  ) : (
                    <Lock
                      className="h-4 w-4 shrink-0 text-trainee-muted"
                      strokeWidth={1.75}
                      aria-label="Locked until enrolled"
                    />
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
