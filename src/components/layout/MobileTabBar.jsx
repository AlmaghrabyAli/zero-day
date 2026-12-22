import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Gamepad2, MessageSquareLock, MoreHorizontal, Shield, Swords } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { MoreMenuSheet } from './MoreMenu.jsx';
import { cn } from '../../utils/cn.js';

const ITEMS = [
  { to: '/algorithms', labelKey: 'nav.algorithms', icon: Shield, match: (p) => p.startsWith('/algorithms') },
  { to: '/attack-lab', labelKey: 'nav.attackLabShort', icon: Swords, match: (p) => p.startsWith('/attack-lab') },
  { to: '/secret-chat', labelKey: 'nav.secretChatShort', icon: MessageSquareLock, match: (p) => p.startsWith('/secret-chat') },
  { to: '/game', labelKey: 'nav.game', icon: Gamepad2, match: (p) => p.startsWith('/game') },
];

const MORE_PATHS = ['/timeline', '/self-test', '/settings', '/about'];

export function MobileTabBar() {
  const { t } = useTranslation();
  const location = useLocation();
  const [sheetOpen, setSheetOpen] = useState(false);
  const moreActive = MORE_PATHS.some((p) => location.pathname.startsWith(p));

  return (
    <>
      <nav
        aria-label={t('nav.mobileNavigation')}
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[var(--color-bg)]/92 backdrop-blur-md border-t border-[var(--color-border-subtle)] pb-safe"
      >
        <div className="grid grid-cols-5 h-16">
          {ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.match(location.pathname);
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative flex flex-col items-center justify-center gap-1 min-h-11 px-1 text-[11px] font-medium transition-colors duration-150',
                  active ? 'text-[var(--color-primary)] font-semibold' : 'text-[var(--color-text-muted)]'
                )}
              >
                {active ? (
                  <span
                    className="absolute top-0 inset-x-4 h-[2px] rounded-b-full bg-[var(--color-primary)]"
                    aria-hidden="true"
                  />
                ) : null}
                <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="truncate max-w-full">{t(item.labelKey)}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            aria-expanded={sheetOpen}
            className={cn(
              'relative flex flex-col items-center justify-center gap-1 min-h-11 px-1 text-[11px] font-medium transition-colors duration-150',
              moreActive || sheetOpen ? 'text-[var(--color-primary)] font-semibold' : 'text-[var(--color-text-muted)]'
            )}
          >
            {moreActive || sheetOpen ? (
              <span
                className="absolute top-0 inset-x-4 h-[2px] rounded-b-full bg-[var(--color-primary)]"
                aria-hidden="true"
              />
            ) : null}
            <MoreHorizontal className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="truncate max-w-full">{t('nav.more')}</span>
          </button>
        </div>
      </nav>
      <MoreMenuSheet open={sheetOpen} onClose={() => setSheetOpen(false)} />
    </>
  );
}
