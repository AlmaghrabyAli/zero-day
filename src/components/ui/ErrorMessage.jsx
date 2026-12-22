import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { cn } from '../../utils/cn.js';

const VARIANT_MAP = {
  error: {
    icon: AlertCircle,
    color: 'var(--color-status-broken)',
    bg: 'var(--color-status-broken-bg)',
    border: 'var(--color-status-broken-border)',
    role: 'alert',
  },
  warning: {
    icon: AlertTriangle,
    color: 'var(--color-status-legacy)',
    bg: 'var(--color-status-legacy-bg)',
    border: 'var(--color-status-legacy-border)',
    role: 'status',
  },
  success: {
    icon: CheckCircle2,
    color: 'var(--color-status-secure)',
    bg: 'var(--color-status-secure-bg)',
    border: 'var(--color-status-secure-border)',
    role: 'status',
  },
  info: {
    icon: Info,
    color: 'var(--color-status-educational)',
    bg: 'var(--color-status-educational-bg)',
    border: 'var(--color-status-educational-border)',
    role: 'status',
  },
};

export function ErrorMessage({ message, variant = 'error', icon: CustomIcon, className = '' }) {
  if (!message) return null;
  const v = VARIANT_MAP[variant] || VARIANT_MAP.error;
  const Icon = CustomIcon || v.icon;

  return (
    <div
      role={v.role}
      className={cn(
        'flex items-start gap-3 p-3.5 rounded-[var(--radius-control)] border text-sm leading-relaxed',
        className
      )}
      style={{
        color: v.color,
        backgroundColor: v.bg,
        borderColor: v.border,
      }}
    >
      <Icon className="w-[18px] h-[18px] shrink-0 mt-0.5" aria-hidden="true" />
      <span className="text-[var(--color-text)]">{message}</span>
    </div>
  );
}
