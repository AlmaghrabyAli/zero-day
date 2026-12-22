import { cn } from '../../utils/cn.js';

export function Skeleton({ className = '', height = 'h-4', width = 'w-full' }) {
  return (
    <div
      aria-hidden="true"
      className={cn('zd-skeleton rounded-[var(--radius-control)]', height, width, className)}
    />
  );
}

export function PageSkeleton() {
  return (
    <div className="space-y-6 py-4" aria-busy="true">
      <div className="space-y-3">
        <Skeleton height="h-8" width="w-48" />
        <Skeleton height="h-4" width="w-80 max-w-full" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-3"
          >
            <Skeleton height="h-6" width="w-6" />
            <Skeleton height="h-5" width="w-32" />
            <Skeleton height="h-4" width="w-full" />
            <Skeleton height="h-6" width="w-24" />
          </div>
        ))}
      </div>
    </div>
  );
}
