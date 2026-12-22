import { Link } from 'react-router-dom';
import { ArrowRight, Binary, KeyRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { SpotlightCard } from '../components/ui/SpotlightCard.jsx';
import { ErrorMessage } from '../components/ui/ErrorMessage.jsx';

const TOOLS = [
  { id: 'caesarBruteForce', num: '01', to: '/attack-lab/caesar-brute-force', icon: KeyRound },
  { id: 'rsaFactoring', num: '02', to: '/attack-lab/rsa-factoring', icon: Binary },
];

function ToolArtwork({ id }) {
  if (id === 'caesarBruteForce') {
    return (
      <svg viewBox="0 0 120 72" fill="none" className="w-full h-16 text-[var(--color-primary)]" aria-hidden="true">
        <circle cx="60" cy="36" r="28" stroke="currentColor" strokeWidth="1" strokeDasharray="3 5" opacity="0.45" />
        <circle cx="60" cy="36" r="19" stroke="var(--color-accent)" strokeWidth="1.25" strokeDasharray="16 8" opacity="0.65" className="origin-[60px_36px] transition-transform duration-500 group-hover:rotate-45" />
        <circle cx="60" cy="36" r="9" stroke="currentColor" strokeWidth="1.25" opacity="0.85" />
        <circle cx="60" cy="17" r="2.2" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 72" fill="none" className="w-full h-16 text-[var(--color-primary)]" aria-hidden="true">
      <line x1="60" y1="14" x2="32" y2="48" stroke="var(--color-border)" strokeWidth="1.2" />
      <line x1="60" y1="14" x2="88" y2="48" stroke="var(--color-border)" strokeWidth="1.2" />
      <line x1="32" y1="48" x2="88" y2="48" stroke="var(--color-accent)" strokeWidth="1" strokeDasharray="3 4" opacity="0.55" />
      <circle cx="60" cy="14" r="6" fill="var(--color-surface-inset)" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="32" cy="48" r="5" fill="var(--color-surface-inset)" stroke="var(--color-accent)" strokeWidth="1.5" />
      <circle cx="88" cy="48" r="5" fill="var(--color-surface-inset)" stroke="var(--color-accent)" strokeWidth="1.5" />
    </svg>
  );
}

export default function AttackLab() {
  const { t } = useTranslation();

  return (
    <div className="space-y-8">
      <PageHeader title={t('nav.attackLab')} subtitle={t('attackLab.subtitle')} />

      <ErrorMessage variant="info" message={t('attackLab.educationalNotice')} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {TOOLS.map((tool, idx) => {
          const Icon = tool.icon;
          return (
            <Link
              key={tool.id}
              to={tool.to}
              className="group focus-visible:outline-none rounded-[var(--radius-card)] zd-fade-up"
              style={{ animationDelay: `${idx * 70}ms` }}
            >
              <SpotlightCard className="h-full justify-between gap-6 group-focus-visible:ring-2 group-focus-visible:ring-[var(--color-primary)]">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="inline-flex items-center justify-center w-11 h-11 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-inset)] text-[var(--color-primary)] group-hover:border-[var(--color-primary)]/60 group-hover:shadow-[0_0_18px_-4px_var(--color-glow-primary)] transition-all duration-200">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <span
                      aria-hidden="true"
                      className="font-mono text-xs font-semibold text-[var(--color-text-muted)] group-hover:text-[var(--color-primary)] transition-colors ltr-island"
                    >
                      {tool.num}
                    </span>
                  </div>

                  {/* Subtle cryptanalysis vector chamber */}
                  <div className="rounded-[var(--radius-control)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] py-2 px-3">
                    <ToolArtwork id={tool.id} />
                  </div>

                  <div className="space-y-2">
                    <h2 className="text-h3 text-[var(--color-text)] group-hover:text-[var(--color-primary)] transition-colors">
                      {t(`attackLab.tools.${tool.id}.title`)}
                    </h2>
                    <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">
                      {t(`attackLab.tools.${tool.id}.description`)}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-primary)] pt-3 border-t border-[var(--color-border-subtle)]">
                  <span>{t('attackLab.openTool')}</span>
                  <ArrowRight
                    className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1"
                    aria-hidden="true"
                  />
                </span>
              </SpotlightCard>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
