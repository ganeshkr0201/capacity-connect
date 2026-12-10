import { ArrowLeft, ArrowRight, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui';

function formatExperienceYears(entry) {
  const start = entry.startYear;
  const end = entry.current ? 'Present' : entry.endYear || '';
  return end ? `${start} – ${end}` : `${start}`;
}

function formatEducationYears(entry) {
  return entry.endYear ? `${entry.startYear} – ${entry.endYear}` : `${entry.startYear}`;
}

function sortChronological(entries, isExperience) {
  return [...entries].sort((a, b) => {
    if (isExperience) {
      if (Boolean(a.current) !== Boolean(b.current)) {
        return a.current ? 1 : -1;
      }
    }
    if ((a.startYear || 0) !== (b.startYear || 0)) {
      return (a.startYear || 0) - (b.startYear || 0);
    }
    return (a.startMonth || 0) - (b.startMonth || 0);
  });
}

export function ProfileTimelineSection({
  id,
  heading,
  items = [],
  variant = 'experience',
  isOwner = false,
  placeholderText,
  onAdd,
  onEdit,
  onDelete,
  onReorder,
}) {
  const isExperience = variant === 'experience';
  const sortedItems = sortChronological(items, isExperience);

  const handleMove = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= sortedItems.length) return;
    const next = [...sortedItems];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    onReorder?.(next.map((item) => item.id));
  };

  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className="scroll-mt-32 border-b border-[#E3E8F0] py-8"
    >
      <div className="mb-6 flex items-center justify-between gap-3">
        <h2 id={`${id}-heading`} className="text-xl font-bold text-[#1C1F29]">
          {heading}
        </h2>
        {isOwner && (
          <Button
            type="button"
            variant="secondary"
            onClick={() => onAdd?.()}
            className="border border-[#E3E8F0] bg-white text-xs font-medium text-[#283987] hover:bg-[#EFF2F9]"
          >
            <Plus className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
            Add
          </Button>
        )}
      </div>

      {sortedItems.length === 0 ? (
        isOwner ? (
          <button
            type="button"
            onClick={() => onAdd?.()}
            className="w-full rounded-xl border border-dashed border-[#E3E8F0] bg-[#FDFDFD] p-5 text-left text-sm text-[#5C6271] hover:border-[#283987] hover:text-[#283987]"
          >
            {placeholderText}
          </button>
        ) : (
          <p className="text-sm text-[#5C6271]">No entries added yet.</p>
        )
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {sortedItems.map((entry, idx) => {
            const years = isExperience
              ? formatExperienceYears(entry)
              : formatEducationYears(entry);
            const primaryTitle = isExperience ? entry.title : entry.degree;
            const secondaryLine = isExperience
              ? `${entry.organization} (${entry.employmentType})`
              : entry.institution;
            const tertiaryLine = isExperience ? entry.location : entry.fieldOfStudy;

            return (
              <article
                key={entry.id || `${primaryTitle}-${idx}`}
                className="relative flex flex-col justify-between border-l-2 border-[#E3E8F0] pl-5 sm:border-l-0 sm:pl-0"
              >
                {/* Mobile left-line circle */}
                <span
                  aria-hidden="true"
                  className="absolute -left-[7px] top-1.5 h-3 w-3 rounded-full border-2 border-[#283987] bg-white sm:hidden"
                />

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#283987]">
                      {years}
                    </span>
                    {isOwner && (
                      <div className="flex items-center gap-1">
                        {sortedItems.length > 1 && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleMove(idx, -1)}
                              disabled={idx === 0}
                              aria-label={`Move ${primaryTitle} earlier`}
                              className="rounded p-1 text-[#5C6271] hover:bg-[#EFF2F9] hover:text-[#283987] disabled:opacity-30"
                            >
                              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMove(idx, 1)}
                              disabled={idx === sortedItems.length - 1}
                              aria-label={`Move ${primaryTitle} later`}
                              className="rounded p-1 text-[#5C6271] hover:bg-[#EFF2F9] hover:text-[#283987] disabled:opacity-30"
                            >
                              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => onEdit?.(entry)}
                          aria-label={`Edit ${primaryTitle}`}
                          className="rounded p-1 text-[#5C6271] hover:bg-[#EFF2F9] hover:text-[#283987]"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete?.(entry)}
                          aria-label={`Delete ${primaryTitle}`}
                          className="rounded p-1 text-[#5C6271] hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>

                  <h3
                    data-testid={isExperience ? 'experience-title' : 'education-title'}
                    className="mt-1.5 text-base font-bold text-[#1C1F29]"
                  >
                    {primaryTitle}
                  </h3>
                  <p className="mt-0.5 text-sm text-[#1C1F29]">
                    {isExperience ? (
                      <>
                        {entry.organization}{' '}
                        <span className="text-[#5C6271]">({entry.employmentType})</span>
                      </>
                    ) : (
                      secondaryLine
                    )}
                  </p>
                  {tertiaryLine ? (
                    <p className="mt-0.5 text-xs text-[#5C6271]">{tertiaryLine}</p>
                  ) : null}
                  {entry.description ? (
                    <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-[#5C6271]">
                      {entry.description}
                    </p>
                  ) : null}
                </div>

                {/* Desktop horizontal timeline bar + empty circle */}
                <div className="mt-4 hidden items-center sm:flex" aria-hidden="true">
                  <span className="h-3 w-3 shrink-0 rounded-full border-2 border-[#283987] bg-white" />
                  <span className="h-px flex-1 bg-[#E3E8F0]" />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
