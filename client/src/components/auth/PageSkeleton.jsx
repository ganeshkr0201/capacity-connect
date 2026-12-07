import { Logo, Skeleton } from '@/components/ui';

export function PageSkeleton() {
  return (
    <div
      data-testid="auth-loading-skeleton"
      className="min-h-screen bg-surface p-6 sm:p-10"
      aria-label="Loading workspace"
      role="status"
    >
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex items-center justify-between">
          <Logo variant="mark" height={40} padded />
          <Skeleton className="h-9 w-24" />
        </div>
        <Skeleton className="h-32 w-full rounded-[12px]" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-28 w-full rounded-[12px]" />
          <Skeleton className="h-28 w-full rounded-[12px]" />
          <Skeleton className="h-28 w-full rounded-[12px]" />
        </div>
      </div>
      <span className="sr-only">Loading</span>
    </div>
  );
}
