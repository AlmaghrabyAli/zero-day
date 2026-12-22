import { cn } from '../../utils/cn.js';
import { Button } from './Button.jsx';

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  headingLevel = 'h3',
  className = '',
}) {
  const Heading = headingLevel;
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center gap-3.5 px-6 py-12 sm:py-16 rounded-[var(--radius-card)] border border-dashed border-[var(--color-border)] bg-[var(--color-surface)]/60',
        className
      )}
    >
      {Icon ? (
        <div className="w-12 h-12 rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-primary)]">
          <Icon className="w-6 h-6" aria-hidden="true" />
        </div>
      ) : null}
      <div className="space-y-1.5">
        <Heading className="text-h3 text-[var(--color-text)]">{title}</Heading>
        {description ? (
          <p className="text-sm text-[var(--color-text-muted)] max-w-md mx-auto leading-relaxed">
            {description}
          </p>
        ) : null}
      </div>
      {actionLabel && onAction ? (
        <div className="pt-1">
          <Button variant="secondary" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
