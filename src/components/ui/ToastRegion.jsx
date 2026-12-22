import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useToast } from '../../hooks/useToast.js';
import { cn } from '../../utils/cn.js';

const TOAST_STYLES = {
  success: { icon: CheckCircle2, color: 'var(--color-status-secure)' },
  error: { icon: AlertCircle, color: 'var(--color-status-broken)' },
  info: { icon: Info, color: 'var(--color-primary)' },
};

export function ToastRegion() {
  const { toasts, dismissToast } = useToast();
  const { t } = useTranslation();

  if (!toasts.length) return null;

  return (
    <div
      className={cn(
        'fixed z-50 flex flex-col gap-2 pointer-events-none',
        'bottom-20 inset-x-4 lg:bottom-6 lg:inset-x-auto lg:end-6 lg:max-w-sm'
      )}
    >
      {toasts.map((toast) => {
        const s = TOAST_STYLES[toast.variant] || TOAST_STYLES.info;
        const Icon = s.icon;
        const isError = toast.variant === 'error';
        return (
          <div
            key={toast.id}
            role={isError ? 'alert' : 'status'}
            aria-live={isError ? 'assertive' : 'polite'}
            className="pointer-events-auto flex items-center gap-3 p-3.5 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface-raised)] text-[var(--color-text)] shadow-[var(--shadow-overlay)]"
          >
            <Icon className="w-5 h-5 shrink-0" style={{ color: s.color }} aria-hidden="true" />
            <span className="flex-1 text-sm">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label={t('common.dismiss')}
              className="inline-flex items-center justify-center w-8 h-8 rounded-[var(--radius-control)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface)] transition-colors duration-150 shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
