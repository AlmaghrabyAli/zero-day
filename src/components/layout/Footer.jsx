import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Logo } from './Logo.jsx';

export function Footer() {
  const { t } = useTranslation();
  const links = [
    { to: '/algorithms', label: t('nav.algorithms') },
    { to: '/attack-lab', label: t('nav.attackLab') },
    { to: '/secret-chat', label: t('nav.secretChat') },
    { to: '/game', label: t('nav.game') },
  ];

  return (
    <footer className="relative z-10 border-t border-[var(--color-border-subtle)] bg-[var(--color-bg)] mt-auto mb-16 lg:mb-0 presenter-hide">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-6">
        <Link to="/" className="inline-flex items-center rounded-[var(--radius-control)] hover:opacity-85 transition-opacity">
          <Logo />
        </Link>
        <nav aria-label="Footer" className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="text-sm font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors duration-150"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <p className="text-sm text-[var(--color-text-muted)] text-center sm:text-end">
          {t('app.footerCredit')}
        </p>
      </div>
    </footer>
  );
}
