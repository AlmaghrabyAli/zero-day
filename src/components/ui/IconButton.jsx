import { cn } from '../../utils/cn.js';

export function IconButton({
  icon: Icon,
  label,
  variant = 'ghost',
  active = false,
  className = '',
  type = 'button',
  children,
  ...props
}) {
  const variantClass =
    variant === 'secondary'
      ? 'border border-[var(--color-border)] bg-transparent text-[var(--color-text)] hover:bg-[var(--color-surface-raised)]'
      : variant === 'surface'
      ? 'border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-surface-raised)]'
      : active
      ? 'bg-[var(--color-primary-tint)] text-[var(--color-primary)] border border-transparent'
      : 'bg-transparent text-[var(--color-text)] border border-transparent hover:bg-[var(--color-surface-raised)]';

  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex items-center justify-center w-11 h-11 min-w-11 min-h-11 rounded-[var(--radius-control)] transition-colors duration-150 ease-out shrink-0',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        variantClass,
        className
      )}
      {...props}
    >
      {Icon ? <Icon className="w-5 h-5" aria-hidden="true" /> : children}
    </button>
  );
}
