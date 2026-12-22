import { cn } from '../../utils/cn.js';

export function ProgressBar({ value = 0, max = 100, label, color = 'var(--color-primary)', className = '' }) {
  const safeMax = max > 0 ? max : 100;
  const pct = Math.max(0, Math.min(100, Math.round((value / safeMax) * 100)));

  return (
    <div className={cn('w-full', className)}>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={Math.round(value)}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        className="w-full h-2 rounded-full bg-[var(--color-surface-inset)] border border-[var(--color-border-subtle)] overflow-hidden"
      >
        <div
          className="h-full rounded-full transition-[width] duration-300 ease-[var(--ease-out-quart)]"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}
