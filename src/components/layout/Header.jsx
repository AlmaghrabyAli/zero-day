import { useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../hooks/useTheme.js';
import { Logo } from './Logo.jsx';
import { MoreMenuDropdown } from './MoreMenu.jsx';
import { IconButton } from '../ui/IconButton.jsx';
import { cn } from '../../utils/cn.js';

const PRIMARY_LINKS = [
  { to: '/algorithms', labelKey: 'nav.algorithms', match: (p) => p.startsWith('/algorithms') },
  { to: '/attack-lab', labelKey: 'nav.attackLab', match: (p) => p.startsWith('/attack-lab') },
  { to: '/secret-chat', labelKey: 'nav.secretChat', match: (p) => p.startsWith('/secret-chat') },
  { to: '/game', labelKey: 'nav.game', match: (p) => p.startsWith('/game') },
];

const MORE_PATHS = ['/timeline', '/self-test', '/settings', '/about'];

export function Header() {
  const { t, i18n } = useTranslation();
  const { resolvedTheme, cycleTheme } = useTheme();
  const location = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreBtnRef = useRef(null);

  const isAr = i18n.language === 'ar';
  const moreActive = MORE_PATHS.some((p) => location.pathname.startsWith(p));

  const toggleLanguage = () => {
    i18n.changeLanguage(isAr ? 'en' : 'ar');
  };

  return (
    <header className="sticky top-0 z-40 h-16 bg-[var(--color-bg)]/88 backdrop-blur-md border-b border-[var(--color-border-subtle)]">
      <div className="zd-trace-line absolute bottom-0 inset-x-0 h-px opacity-55 pointer-events-none" aria-hidden="true" />
      <div className="mx-auto max-w-[1200px] h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6 lg:gap-10 min-w-0">
          <Link
            to="/"
            className="inline-flex items-center rounded-[var(--radius-control)] py-1 transition-opacity duration-150 hover:opacity-85 focus-visible:outline-2"
            aria-label={`${t('app.name')} — ${t('nav.home')}`}
          >
            <Logo />
          </Link>

          <nav aria-label={t('nav.mainNavigation')} className="hidden lg:flex items-center gap-1">
            {PRIMARY_LINKS.map((link) => {
              const active = link.match(location.pathname);
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative inline-flex items-center h-16 px-3.5 text-sm font-medium whitespace-nowrap transition-colors duration-150',
                    active
                      ? 'text-[var(--color-text)] font-semibold'
                      : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                  )}
                >
                  {t(link.labelKey)}
                  {active ? (
                    <span
                      className="absolute bottom-0 inset-x-3.5 h-[2px] rounded-t-full bg-[var(--color-primary)]"
                      aria-hidden="true"
                    />
                  ) : null}
                </Link>
              );
            })}

            <div className="relative">
              <button
                ref={moreBtnRef}
                type="button"
                aria-expanded={moreOpen}
                aria-haspopup="menu"
                onClick={() => setMoreOpen((v) => !v)}
                className={cn(
                  'relative inline-flex items-center gap-1 h-16 px-3.5 text-sm font-medium whitespace-nowrap transition-colors duration-150',
                  moreActive || moreOpen
                    ? 'text-[var(--color-text)] font-semibold'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                )}
              >
                <span>{t('nav.more')}</span>
                <ChevronDown
                  className={cn('w-4 h-4 transition-transform duration-150', moreOpen && 'rotate-180')}
                  aria-hidden="true"
                />
                {moreActive ? (
                  <span
                    className="absolute bottom-0 inset-x-3.5 h-[2px] rounded-t-full bg-[var(--color-primary)]"
                    aria-hidden="true"
                  />
                ) : null}
              </button>
              <MoreMenuDropdown
                open={moreOpen}
                onClose={() => setMoreOpen(false)}
                anchorRef={moreBtnRef}
              />
            </div>
          </nav>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <IconButton
            icon={resolvedTheme === 'dark' ? Sun : Moon}
            label={`${t('nav.themeToggle')} (${t(`theme.${resolvedTheme}`)})`}
            onClick={cycleTheme}
          />
          <button
            type="button"
            onClick={toggleLanguage}
            aria-label={t('nav.langToggle')}
            className="inline-flex items-center justify-center h-11 px-3 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] text-xs font-semibold text-[var(--color-text)] hover:border-[var(--color-primary-border-hover)] hover:bg-[var(--color-surface-raised)] transition-colors duration-150 whitespace-nowrap"
            dir="ltr"
          >
            <span className={!isAr ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-muted)]'}>EN</span>
            <span className="mx-1.5 text-[var(--color-border)]">/</span>
            <span className={isAr ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-muted)]'}>AR</span>
          </button>
        </div>
      </div>
    </header>
  );
}
