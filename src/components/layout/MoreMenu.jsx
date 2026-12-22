import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, Clock, Info, Presentation, Settings, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePresenterMode } from '../../hooks/usePresenterMode.js';
import { Toggle } from '../ui/Toggle.jsx';
import { Dropdown } from '../ui/Dropdown.jsx';
import { IconButton } from '../ui/IconButton.jsx';
import { cn } from '../../utils/cn.js';

function MoreMenuItems({ onNavigate }) {
  const { t } = useTranslation();
  const location = useLocation();
  const { presenterMode, togglePresenterMode } = usePresenterMode();

  const links = [
    { to: '/timeline', label: t('nav.timeline'), icon: Clock },
    { to: '/self-test', label: t('nav.selfTest'), icon: CheckCircle2 },
    { to: '/settings', label: t('nav.settings'), icon: Settings },
    { to: '/about', label: t('nav.about'), icon: Info },
  ];

  return (
    <div className="flex flex-col gap-1">
      {links.slice(0, 2).map((item) => {
        const Icon = item.icon;
        const active = location.pathname === item.to;
        return (
          <Link
            key={item.to}
            to={item.to}
            role="menuitem"
            onClick={onNavigate}
            className={cn(
              'flex items-center gap-3 h-10 px-3 rounded-[var(--radius-control)] text-sm font-medium transition-colors duration-150',
              active
                ? 'bg-[var(--color-primary-tint)] text-[var(--color-primary)] font-semibold'
                : 'text-[var(--color-text)] hover:bg-[var(--color-surface)]'
            )}
          >
            <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}

      <div className="my-1 border-t border-[var(--color-border)]" role="separator" />

      <div className="flex items-center justify-between gap-3 h-11 px-3 rounded-[var(--radius-control)]">
        <span className="flex items-center gap-3 text-sm font-medium text-[var(--color-text)]">
          <Presentation className="w-4 h-4 shrink-0 text-[var(--color-text-muted)]" aria-hidden="true" />
          <span>{t('nav.presenterMode')}</span>
        </span>
        <Toggle
          checked={presenterMode}
          onChange={togglePresenterMode}
          label=""
          id="more-presenter-toggle"
        />
      </div>

      <div className="my-1 border-t border-[var(--color-border)]" role="separator" />

      {links.slice(2).map((item) => {
        const Icon = item.icon;
        const active = location.pathname === item.to;
        return (
          <Link
            key={item.to}
            to={item.to}
            role="menuitem"
            onClick={onNavigate}
            className={cn(
              'flex items-center gap-3 h-10 px-3 rounded-[var(--radius-control)] text-sm font-medium transition-colors duration-150',
              active
                ? 'bg-[var(--color-primary-tint)] text-[var(--color-primary)] font-semibold'
                : 'text-[var(--color-text)] hover:bg-[var(--color-surface)]'
            )}
          >
            <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </div>
  );
}

export function MoreMenuDropdown({ open, onClose, anchorRef }) {
  return (
    <Dropdown open={open} onClose={onClose} anchorRef={anchorRef} align="end">
      <MoreMenuItems onNavigate={onClose} />
    </Dropdown>
  );
}

export function MoreMenuSheet({ open, onClose }) {
  const { t } = useTranslation();

  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 lg:hidden flex items-end bg-black/60"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('nav.more')}
        className="w-full rounded-t-[var(--radius-modal)] border-t border-[var(--color-border)] bg-[var(--color-surface-raised)] p-4 pb-safe shadow-[var(--shadow-overlay)]"
      >
        <div className="mx-auto w-10 h-1 rounded-full bg-[var(--color-border)] mb-3" aria-hidden="true" />
        <div className="flex items-center justify-between mb-2 px-1">
          <span className="text-base font-semibold text-[var(--color-text)]">{t('nav.more')}</span>
          <IconButton icon={X} label={t('common.close')} onClick={onClose} />
        </div>
        <MoreMenuItems onNavigate={onClose} />
      </div>
    </div>
  );
}
