import { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

/**
 * @param {Object} props
 * @param {string} [props.className]
 * @param {'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'} [props.variant='primary']
 * @param {'sm' | 'md' | 'lg'} [props.size='md']
 * @param {boolean} [props.isLoading]
 * @param {boolean} [props.disabled]
 * @param {React.ReactNode} [props.children]
 */
export const Button = forwardRef(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      type = 'button',
      isLoading = false,
      disabled = false,
      children,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center gap-2 font-medium rounded-[8px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';

    const variants = {
      primary:
        'bg-primary-600 text-white hover:bg-primary-700 active:bg-primary-800',
      secondary:
        'bg-white text-ink border border-slate-200 hover:bg-slate-50 active:bg-slate-100',
      outline:
        'border border-slate-200 bg-transparent text-ink hover:bg-slate-50 active:bg-slate-100',
      ghost:
        'bg-transparent text-ink-secondary hover:text-ink hover:bg-slate-100',
      danger:
        'bg-red-600 text-white hover:bg-red-700 active:bg-red-800 focus-visible:ring-red-600',
    };

    const sizes = {
      sm: 'min-h-[44px] px-3 py-2 text-sm',
      md: 'min-h-[44px] px-4 py-2 text-sm',
      lg: 'min-h-[48px] px-6 py-3 text-base',
    };

    return (
      <button
        ref={ref}
        type={type}
        className={cn(baseStyles, variants[variant] || variants.primary, sizes[size] || sizes.md, className)}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} aria-hidden="true" />}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
