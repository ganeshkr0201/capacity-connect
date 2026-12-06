import { cn } from '@/lib/cn';

export function Skeleton({ className, ...props }) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded-[8px] bg-slate-200/80', className)}
      {...props}
    />
  );
}
