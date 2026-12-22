import { useId } from 'react';
import { AlertCircle, ChevronDown } from 'lucide-react';
import { cn } from '../../utils/cn.js';

export function Select({
  id,
  label,
  helper,
  error,
  options = [],
  className = '',
  ...props
}) {
  const autoId = useId();
  const selectId = id || autoId;
  const descId = helper || error ? `${selectId}-desc` : undefined;

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label ? (
        <label htmlFor={selectId} className="text-sm font-medium text-[var(--color-text)]">
          {label}
        </label>
      ) : null}
      <div className="relative">
        <select
          id={selectId}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={descId}
          className={cn(
            'h-11 w-full appearance-none rounded-[var(--radius-control)] ps-3.5 pe-10 text-base bg-[var(--color-input-bg)] text-[var(--color-text)] border transition-[border-color,box-shadow] duration-150',
            'focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            error ? 'border-[var(--color-status-broken)]' : 'border-[var(--color-border)]'
          )}
          {...props}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} className="bg-[var(--color-surface)] text-[var(--color-text)]">
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--color-text-muted)]"
          aria-hidden="true"
        />
      </div>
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
