import { cn } from '../../utils/cn.js';

export function CategoryChip({ label, active = false, onClick, className = '' }) {
  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        className={cn(
          'inline-flex items-center min-h-11 sm:min-h-9 px-3.5 rounded-[var(--radius-control)] text-xs font-medium border whitespace-nowrap transition-colors duration-150',
          active
            ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)] border-[var(--color-primary)] font-semibold'
            : 'bg-[var(--color-surface)] text-[var(--color-text-muted)] border-[var(--color-border)] hover:text-[var(--color-text)] hover:border-[var(--color-primary-border-hover)] hover:bg-[var(--color-surface-raised)]',
          className
        )}
      >
        {label}
      </button>
    );
  }

  return (
    <span
      className={cn(
        'inline-flex items-center text-xs font-medium text-[var(--color-text-muted)] whitespace-nowrap',
        className
      )}
    >
      {label}
    </span>
  );
}
