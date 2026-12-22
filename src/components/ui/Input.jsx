import { useId } from 'react';
import { AlertCircle } from 'lucide-react';
import { cn } from '../../utils/cn.js';

export function Input({
  id,
  label,
  helper,
  error,
  className = '',
  inputClassName = '',
  mono = false,
  dir,
  ...props
}) {
  const autoId = useId();
  const inputId = id || autoId;
  const descId = helper || error ? `${inputId}-desc` : undefined;

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label ? (
        <label htmlFor={inputId} className="text-sm font-medium text-[var(--color-text)]">
          {label}
        </label>
      ) : null}
      <input
        id={inputId}
        dir={dir}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={descId}
        className={cn(
          'h-11 w-full rounded-[var(--radius-control)] px-3.5 text-base bg-[var(--color-input-bg)] text-[var(--color-text)] border transition-[border-color,box-shadow] duration-150',
          'placeholder:text-[var(--color-text-muted)]/60',
          'focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          error ? 'border-[var(--color-status-broken)]' : 'border-[var(--color-border)]',
          mono && 'font-mono',
          inputClassName
        )}
        {...props}
      />
      {error ? (
        <p id={descId} role="alert" className="flex items-start gap-1.5 text-sm text-[var(--color-status-broken)]">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : helper ? (
        <p id={descId} className="text-sm text-[var(--color-text-muted)]">
          {helper}
        </p>
      ) : null}
    </div>
  );
}
