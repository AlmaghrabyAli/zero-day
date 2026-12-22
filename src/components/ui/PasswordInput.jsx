import { useId, useState } from 'react';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../utils/cn.js';

export function PasswordInput({
  id,
  label,
  helper,
  error,
  className = '',
  ...props
}) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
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
      <div className="relative flex items-center">
        <input
          id={inputId}
          type={visible ? 'text' : 'password'}
          dir="ltr"
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={descId}
          className={cn(
            'h-11 w-full rounded-[var(--radius-control)] ps-3.5 pe-12 text-base font-mono bg-[var(--color-input-bg)] text-[var(--color-text)] border transition-colors duration-150',
            'placeholder:text-[var(--color-text-muted)]/70',
            'focus:border-[var(--color-primary)]',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            error ? 'border-[var(--color-status-broken)]' : 'border-[var(--color-border)]'
          )}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? t('common.hidePassword') : t('common.showPassword')}
          aria-pressed={visible}
          className="absolute end-0 top-0 inline-flex items-center justify-center w-11 h-11 rounded-[var(--radius-control)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors duration-150"
        >
          {visible ? <EyeOff className="w-5 h-5" aria-hidden="true" /> : <Eye className="w-5 h-5" aria-hidden="true" />}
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
