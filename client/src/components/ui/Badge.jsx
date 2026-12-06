import { cn } from '@/lib/cn';
import { USER_STATUS } from '@shared/constants/status';

const BADGE_VARIANTS = {
  [USER_STATUS.PENDING]: 'bg-amber-100 text-amber-900 border-amber-200',
  [USER_STATUS.ACTIVE]: 'bg-emerald-100 text-emerald-900 border-emerald-200',
  [USER_STATUS.REJECTED]: 'bg-red-100 text-red-900 border-red-200',
  [USER_STATUS.SUSPENDED]: 'bg-slate-100 text-slate-700 border-slate-200',
  primary: 'bg-primary-50 text-primary-700 border-primary-200',
  accent: 'bg-accent-100 text-accent-700 border-accent-200',
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
};

/**
 * @param {Object} props
 * @param {'pending' | 'active' | 'rejected' | 'suspended' | 'primary' | 'accent' | 'neutral'} [props.variant='neutral']
 * @param {string} [props.className]
 * @param {React.ReactNode} props.children
 */
export function Badge({ variant = 'neutral', className, children, ...props }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize',
        BADGE_VARIANTS[variant] || BADGE_VARIANTS.neutral,
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
