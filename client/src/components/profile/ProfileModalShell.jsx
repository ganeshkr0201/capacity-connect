import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui';

export function ProfileModalShell({
  open,
  title,
  isDirty = false,
  onClose,
  children,
}) {
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const dialogRef = useRef(null);

  const attemptClose = () => {
    if (isDirty) {
      setConfirmDiscard(true);
      return;
    }
    setConfirmDiscard(false);
    onClose?.();
  };

  useEffect(() => {
    if (!open) return undefined;

    const dialogEl = dialogRef.current;
    const focusableSelector =
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const firstFocusable = dialogEl?.querySelector(focusableSelector);
    firstFocusable?.focus();

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (isDirty) {
          setConfirmDiscard(true);
        } else {
          onClose?.();
        }
        return;
      }
      if (e.key === 'Tab' && dialogEl) {
        const focusables = Array.from(dialogEl.querySelectorAll(focusableSelector));
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, isDirty, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-stretch justify-end bg-[#1C1F29]/50 sm:items-center sm:justify-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) attemptClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-modal-title"
        className="flex h-full w-full max-w-lg flex-col bg-white shadow-xl sm:h-auto sm:max-h-[90vh] sm:rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#E3E8F0] px-5 py-4">
          <h2 id="profile-modal-title" className="text-lg font-bold text-[#1C1F29]">
            {title}
          </h2>
          <button
            type="button"
            onClick={attemptClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#5C6271] hover:bg-[#EFF2F9] hover:text-[#1C1F29]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {confirmDiscard && (
          <div
            role="alert"
            className="flex flex-col gap-2 border-b border-amber-200 bg-amber-50 px-5 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
          >
            <span className="font-medium text-amber-900">
              You have unsaved changes. Discard them?
            </span>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setConfirmDiscard(false)}
              >
                Keep editing
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setConfirmDiscard(false);
                  onClose?.();
                }}
                className="border border-red-300 bg-white text-red-700 hover:bg-red-50"
              >
                Discard
              </Button>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
      </div>
    </div>
  );
}
