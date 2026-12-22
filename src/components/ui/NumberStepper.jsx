import { useId } from 'react';
import { AlertCircle, Minus, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { clamp } from '../../utils/clamp.js';
import { cn } from '../../utils/cn.js';

export function NumberStepper({
  id,
  label,
  helper,
  error,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  disabled = false,
  className = '',
}) {
  const { t } = useTranslation();
  const autoId = useId();
  const inputId = id || autoId;
  const descId = helper || error ? `${inputId}-desc` : undefined;
  const numVal = Number(value);

  const handleStep = (delta) => {
    const base = Number.isFinite(numVal) ? numVal : min;
    onChange(clamp(base + delta, min, max));
  };

  const handleBlur = () => {
    if (!Number.isFinite(numVal)) {
      onChange(min);
    } else {
      onChange(clamp(Math.round(numVal), min, max));
    }
  };

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label ? (
        <label htmlFor={inputId} className="text-sm font-medium text-[var(--color-text)]">
          {label}
        </label>
      ) : null}
      <div
        className={cn(
          'inline-flex items-center h-11 rounded-[var(--radius-control)] border bg-[var(--color-input-bg)] overflow-hidden w-fit',
          error ? 'border-[var(--color-status-broken)]' : 'border-[var(--color-border)]'
        )}
      >
        <button
          type="button"
          onClick={() => handleStep(-step)}
          disabled={disabled || (Number.isFinite(numVal) && numVal <= min)}
          aria-label={t('common.decrease')}
          className="inline-flex items-center justify-center w-11 h-11 text-[var(--color-text)] hover:bg-[var(--color-surface-raised)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-150"
        >
          <Minus className="w-4 h-4" aria-hidden="true" />
        </button>
        <input
          id={inputId}
          type="number"
          dir="ltr"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
          onBlur={handleBlur}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={descId}
          className="w-16 h-full text-center text-base font-mono bg-transparent text-[var(--color-text)] border-x border-[var(--color-border)] focus:outline-none focus-visible:outline-none focus:bg-[var(--color-surface-raised)]"
        />
        <button
          type="button"
          onClick={() => handleStep(step)}
          disabled={disabled || (Number.isFinite(numVal) && numVal >= max)}
          aria-label={t('common.increase')}
          className="inline-flex items-center justify-center w-11 h-11 text-[var(--color-text)] hover:bg-[var(--color-surface-raised)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-150"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
        </button>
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
