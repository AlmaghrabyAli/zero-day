import { AlertTriangle, BookOpen, Hash, ShieldCheck, ShieldOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../utils/cn.js';

const STATUS_STYLE = {
  secure: {
    icon: ShieldCheck,
    color: 'var(--color-status-secure)',
    bg: 'var(--color-status-secure-bg)',
    border: 'var(--color-status-secure-border)',
  },
  legacy: {
    icon: AlertTriangle,
    color: 'var(--color-status-legacy)',
    bg: 'var(--color-status-legacy-bg)',
    border: 'var(--color-status-legacy-border)',
  },
  broken: {
    icon: ShieldOff,
    color: 'var(--color-status-broken)',
    bg: 'var(--color-status-broken-bg)',
    border: 'var(--color-status-broken-border)',
  },
  educational: {
    icon: BookOpen,
    color: 'var(--color-status-educational)',
    bg: 'var(--color-status-educational-bg)',
    border: 'var(--color-status-educational-border)',
  },
  'not-encryption': {
    icon: Hash,
    color: 'var(--color-status-not-encryption)',
    bg: 'var(--color-status-not-encryption-bg)',
    border: 'var(--color-status-not-encryption-border)',
  },
};

/**
 * Dual-coded semantic status label: distinct icon + crisp text label + subtle tint.
 * Never relies on color alone.
 */
export function StatusBadge({ status = 'educational', className = '' }) {
  const { t } = useTranslation();
  const s = STATUS_STYLE[status] || STATUS_STYLE.educational;
  const Icon = s.icon;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[6px] border px-2 py-0.5 text-[11px] font-semibold leading-4 whitespace-nowrap',
        className
      )}
      style={{
        color: s.color,
        backgroundColor: s.bg,
        borderColor: s.border,
      }}
    >
      <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
      <span>{t(`status.${status}`)}</span>
    </span>
  );
}
