import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

const SIZES = {
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-8 w-8',
};

export function Spinner({ size = 'md', label = 'Loading', className }) {
  return (
    <span role="status" className={cn('inline-flex items-center gap-2 text-primary-600', className)}>
      <Loader2
        className={cn('animate-spin', SIZES[size] || SIZES.md)}
        strokeWidth={2}
        aria-hidden="true"
      />
      <span className="sr-only">{label}</span>
    </span>
  );
}
