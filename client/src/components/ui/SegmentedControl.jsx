import { useRef } from 'react';
import { cn } from '@/lib/cn';

/**
 * @param {Object} props
 * @param {string} props.label
 * @param {Array<{ value: string, label: string }>} props.options
 * @param {string} props.value
 * @param {(val: string) => void} props.onChange
 * @param {boolean} [props.disabled]
 * @param {string} [props.className]
 */
export function SegmentedControl({
  label,
  options,
  value,
  onChange,
  disabled = false,
  className,
}) {
  const buttonsRef = useRef([]);

  const handleKeyDown = (e, index) => {
    if (disabled) return;
    let nextIndex = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      nextIndex = (index + 1) % options.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      nextIndex = (index - 1 + options.length) % options.length;
    }

    if (nextIndex !== -1) {
      onChange(options[nextIndex].value);
      buttonsRef.current[nextIndex]?.focus();
    }
  };

  return (
    <div className={cn('w-full', className)}>
      {label && (
        <span className="mb-1.5 block text-sm font-medium text-ink">
          {label}
        </span>
      )}
      <div
        role="radiogroup"
        aria-label={label}
        className="grid grid-flow-col auto-cols-fr gap-1 rounded-[8px] border border-slate-200 bg-slate-100/80 p-1"
      >
        {options.map((option, index) => {
          const isSelected = option.value === value;
          return (
            <button
              key={option.value}
              ref={(el) => {
                buttonsRef.current[index] = el;
              }}
              type="button"
              role="radio"
              aria-checked={isSelected}
              tabIndex={isSelected ? 0 : -1}
              disabled={disabled}
              onClick={() => onChange(option.value)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={cn(
                'min-h-[44px] rounded-[6px] px-3 py-2 text-sm font-medium transition-all cursor-pointer',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-1',
                'disabled:cursor-not-allowed disabled:opacity-50',
                isSelected
                  ? 'bg-white text-primary-600 shadow-xs'
                  : 'text-ink-secondary hover:text-ink'
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
