import { cn } from '../../utils/cn.js';

export function Card({
  children,
  raised = false,
  inset = false,
  interactive = false,
  className = '',
  as: Component = 'div',
  ...props
}) {
  return (
    <Component
      className={cn(
        'rounded-[var(--radius-card)] border p-4 sm:p-6',
        inset
          ? 'bg-[var(--color-surface-inset)] border-[var(--color-border-subtle)]'
          : raised
          ? 'bg-[var(--color-surface-raised)] border-[var(--color-border)] zd-panel-bevel'
          : 'bg-[var(--color-surface)] border-[var(--color-border)] zd-panel-bevel',
        interactive &&
          'transition-[border-color,background-color,transform] duration-200 ease-[var(--ease-out-quart)] hover:border-[var(--color-primary-border-hover)] hover:bg-[var(--color-surface-raised)] hover:-translate-y-0.5',
        className
      )}
      {...props}
    >
      {children}
    </Component>
  );
}
