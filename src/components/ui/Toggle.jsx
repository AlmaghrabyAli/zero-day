import { useId } from 'react';
import { cn } from '../../utils/cn.js';

export function Toggle({
  checked = false,
  onChange,
  label,
  description,
  disabled = false,
  className = '',
  id,
}) {
  const autoId = useId();
  const toggleId = id || autoId;

  return (
    <div className={cn('flex items-center justify-between gap-4', className)}>
      {(label || description) ? (
        <label htmlFor={toggleId} className="flex flex-col gap-0.5 cursor-pointer">
          {label ? <span className="text-sm font-medium text-[var(--color-text)]">{label}</span> : null}
          {description ? <span className="text-sm text-[var(--color-text-muted)]">{description}</span> : null}
        </label>
      ) : null}
      <button
        id={toggleId}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative inline-flex items-center w-11 h-6 rounded-full shrink-0 border transition-colors duration-150',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          checked
            ? 'bg-[var(--color-primary)] border-[var(--color-primary)]'
            : 'bg-[var(--color-surface-raised)] border-[var(--color-border)]'
        )}
      >
        <span
          className={cn(
            'inline-block w-4 h-4 rounded-full transition-transform duration-150',
            checked
              ? 'bg-[var(--color-on-primary)] translate-x-6 rtl:-translate-x-6'
              : 'bg-[var(--color-text-muted)] translate-x-1 rtl:-translate-x-1'
          )}
        />
      </button>
    </div>
  );
}
