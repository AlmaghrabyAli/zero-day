import { useEffect, useId, useRef } from 'react';
import { AlertCircle, ArrowLeftRight, Copy, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../utils/cn.js';

export function Textarea({
  id,
  label,
  helper,
  error,
  value = '',
  onChange,
  maxLength = 10000,
  onCopy,
  onClear,
  onSwap,
  dir = 'auto',
  className = '',
  placeholder,
  ...props
}) {
  const { t } = useTranslation();
  const autoId = useId();
  const textareaId = id || autoId;
  const descId = helper || error ? `${textareaId}-desc` : undefined;
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    const nextHeight = Math.min(320, Math.max(120, el.scrollHeight));
    el.style.height = `${nextHeight}px`;
  }, [value]);

  const showCounter = maxLength > 0 && value.length >= Math.floor(maxLength * 0.8);
  const hasToolbar = Boolean(onCopy || onClear || onSwap);

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <div className="flex items-center justify-between gap-2">
        {label ? (
          <label htmlFor={textareaId} className="text-sm font-medium text-[var(--color-text)]">
            {label}
          </label>
        ) : <span />}
        {hasToolbar ? (
          <div className="flex items-center gap-1">
            {onSwap ? (
              <button
                type="button"
                onClick={onSwap}
                aria-label={t('common.swap')}
                title={t('common.swap')}
                className="inline-flex items-center justify-center gap-1 min-h-11 min-w-11 sm:min-w-0 sm:min-h-8 px-2.5 rounded-[var(--radius-control)] text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-raised)] transition-colors duration-150"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{t('common.swap')}</span>
              </button>
            ) : null}
            {onCopy ? (
              <button
                type="button"
                onClick={onCopy}
                disabled={!value}
                aria-label={t('common.copy')}
                title={t('common.copy')}
                className="inline-flex items-center justify-center gap-1 min-h-11 min-w-11 sm:min-w-0 sm:min-h-8 px-2.5 rounded-[var(--radius-control)] text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-raised)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-150"
              >
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{t('common.copy')}</span>
              </button>
            ) : null}
            {onClear ? (
              <button
                type="button"
                onClick={onClear}
                disabled={!value}
                aria-label={t('common.clear')}
                title={t('common.clear')}
                className="inline-flex items-center justify-center gap-1 min-h-11 min-w-11 sm:min-w-0 sm:min-h-8 px-2.5 rounded-[var(--radius-control)] text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-status-broken)] hover:bg-[var(--color-surface-raised)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-150"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{t('common.clear')}</span>
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      <textarea
        ref={ref}
        id={textareaId}
        dir={dir}
        value={value}
        onChange={onChange}
        maxLength={maxLength}
        placeholder={placeholder}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={descId}
        className={cn(
          'w-full min-h-[120px] max-h-[320px] overflow-y-auto resize-y rounded-[var(--radius-control)] p-3.5 text-base font-mono bg-[var(--color-input-bg)] text-[var(--color-text)] border transition-[border-color,box-shadow] duration-150',
          'placeholder:text-[var(--color-text-muted)]/60',
          'focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20',
          error ? 'border-[var(--color-status-broken)]' : 'border-[var(--color-border)]'
        )}
        {...props}
      />

      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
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
        {showCounter ? (
          <span
            className={cn(
              'text-xs font-mono shrink-0 ltr-island',
              value.length >= maxLength ? 'text-[var(--color-status-broken)]' : 'text-[var(--color-text-muted)]'
            )}
          >
            {value.length.toLocaleString('en-US')} / {maxLength.toLocaleString('en-US')}
          </span>
        ) : null}
      </div>
    </div>
  );
}
