import { Clock, Pencil } from 'lucide-react';

export function ProfileOfficeHoursSection({ officeHours, isOwner = false, onEdit }) {
  const slots = Array.isArray(officeHours?.slots) ? officeHours.slots : [];
  const timezone = officeHours?.timezone || 'IST';
  const note = officeHours?.note || '';
  const hasContent = slots.length > 0 || Boolean(note);

  return (
    <section
      id="office-hours"
      aria-labelledby="office-hours-heading"
      className="scroll-mt-32 border-b border-[#E3E8F0] py-8"
    >
      <div className="mb-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 id="office-hours-heading" className="text-xl font-bold text-[#1C1F29]">
            Office hours
          </h2>
          {hasContent && (
            <span className="rounded-full bg-[#EFF2F9] px-2.5 py-0.5 text-xs font-semibold text-[#283987]">
              {timezone}
            </span>
          )}
        </div>
        {isOwner && (
          <button
            type="button"
            onClick={() => onEdit?.()}
            aria-label="Edit Office hours"
            className="rounded-lg border border-[#E3E8F0] bg-white p-2 text-[#5C6271] hover:bg-[#EFF2F9] hover:text-[#283987]"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {!hasContent ? (
        isOwner ? (
          <button
            type="button"
            onClick={() => onEdit?.()}
            className="w-full rounded-xl border border-dashed border-[#E3E8F0] bg-[#FDFDFD] p-5 text-left text-sm text-[#5C6271] hover:border-[#283987] hover:text-[#283987]"
          >
            Add your weekly office hours so learners know when you are available.
          </button>
        ) : (
          <p className="text-sm text-[#5C6271]">No office hours listed.</p>
        )
      ) : (
        <div className="space-y-4">
          {note ? <p className="text-sm text-[#5C6271]">{note}</p> : null}
          {slots.length > 0 && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {slots.map((slot, idx) => (
                <div
                  key={`${slot.day}-${slot.startTime}-${idx}`}
                  className="flex items-center justify-between rounded-xl border border-[#E3E8F0] bg-white px-4 py-3 text-sm"
                >
                  <span className="font-semibold text-[#1C1F29]">{slot.day}</span>
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#5C6271]">
                    <Clock className="h-3.5 w-3.5 text-[#283987]" aria-hidden="true" />
                    <span>
                      {slot.startTime} – {slot.endTime}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
