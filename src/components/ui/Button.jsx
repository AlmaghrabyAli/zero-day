import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn.js';

const VARIANT_CLASSES = {
  primary:
    'zd-btn-primary text-[var(--color-on-primary)] font-semibold active:translate-y-px border border-transparent',
  secondary:
    'bg-[var(--color-surface)] text-[var(--color-text)] font-medium border border-[var(--color-border)] hover:border-[var(--color-primary-border-hover)] hover:bg-[var(--color-surface-raised)] active:translate-y-px',
  ghost:
    'bg-transparent text-[var(--color-primary)] font-medium border border-transparent hover:bg-[var(--color-primary-tint)] active:translate-y-px',
  danger:
    'bg-[var(--color-status-broken)] text-[var(--color-on-primary)] font-semibold border border-transparent hover:opacity-90 active:translate-y-px',
};

const SIZE_CLASSES = {
  default: 'h-11 px-4 text-sm',
  lg: 'h-[50px] px-6 text-[0.95rem]',
};

export function Button({
  children,
  variant = 'primary',
  size = 'default',
  loading = false,
  disabled = false,
  icon: Icon,
  iconEnd: IconEnd,
  fullWidth = false,
  type = 'button',
  className = '',
  ...props
}) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-[var(--radius-control)] whitespace-nowrap transition-[background-color,border-color,color,transform,box-shadow] duration-150 ease-out',
        'disabled:opacity-50 disabled:cursor-not-allowed disabled:active:translate-y-0',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
        SIZE_CLASSES[size] || SIZE_CLASSES.default,
        fullWidth && 'w-full',
        className
      )}
      {...props}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 shrink-0 animate-spin" aria-hidden="true" />
      ) : Icon ? (
        <Icon className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
      ) : null}
      <span>{children}</span>
      {!loading && IconEnd ? (
        <IconEnd className="w-[18px] h-[18px] shrink-0 rtl:rotate-180" aria-hidden="true" />
      ) : null}
    </button>
  );
}
