import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Gamepad2,
  Globe,
  ShieldCheck,
  Swords,
  TerminalSquare,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ALGORITHMS } from '../data/algorithms.js';
import { useReveal } from '../hooks/useReveal.js';
import { Button } from '../components/ui/Button.jsx';
import { SpotlightCard } from '../components/ui/SpotlightCard.jsx';
import { StatusBadge } from '../components/ui/StatusBadge.jsx';
import { HeroInstrument } from '../components/home/HeroInstrument.jsx';
import { CryptoCanvasBackdrop } from '../components/home/CryptoCanvasBackdrop.jsx';
import { cn } from '../utils/cn.js';

const PATHS = [
  { key: 'try', num: '01', to: '/algorithms/caesar/try', icon: TerminalSquare },
  { key: 'learn', num: '02', to: '/algorithms/caesar/learn', icon: BookOpen },
  { key: 'break', num: '03', to: '/attack-lab', icon: Swords },
  { key: 'play', num: '04', to: '/game', icon: Gamepad2 },
];

const BENEFITS = [
  { key: 'local', icon: ShieldCheck },
  { key: 'real', icon: CheckCircle2 },
  { key: 'bilingual', icon: Globe },
];

function PathMotif({ type }) {
  if (type === 'try') {
    return (
      <svg viewBox="0 0 64 40" className="w-16 h-10 text-[var(--color-primary)] opacity-55 group-hover:opacity-100 transition-opacity duration-300" fill="none" aria-hidden="true">
        <path d="M6 28 A26 26 0 0 1 58 28" stroke="currentColor" strokeWidth="1.2" strokeDasharray="3 4" />
        <path d="M14 28 A18 18 0 0 1 50 28" stroke="currentColor" strokeWidth="1.5" className="origin-[32px_28px] transition-transform duration-500 group-hover:rotate-12" />
        <circle cx="32" cy="10" r="2.5" fill="currentColor" />
      </svg>
    );
  }
  if (type === 'learn') {
    return (
      <svg viewBox="0 0 64 40" className="w-16 h-10 text-[var(--color-accent)] opacity-55 group-hover:opacity-100 transition-opacity duration-300" fill="none" aria-hidden="true">
        <rect x="10" y="14" width="26" height="18" rx="3" stroke="currentColor" strokeWidth="1.2" className="transition-transform duration-300 group-hover:-translate-x-1" />
        <rect x="28" y="8" width="26" height="18" rx="3" stroke="var(--color-primary)" strokeWidth="1.2" className="transition-transform duration-300 group-hover:translate-x-1" />
      </svg>
    );
  }
  if (type === 'break') {
    return (
      <svg viewBox="0 0 64 40" className="w-16 h-10 text-[var(--color-primary)] opacity-55 group-hover:opacity-100 transition-opacity duration-300" fill="none" aria-hidden="true">
        <circle cx="32" cy="20" r="14" stroke="currentColor" strokeWidth="1.2" strokeDasharray="10 5 4 5" className="origin-[32px_20px] transition-transform duration-500 group-hover:rotate-45" />
        <line x1="18" y1="30" x2="46" y2="10" stroke="var(--color-accent)" strokeWidth="1.5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 40" className="w-16 h-10 text-[var(--color-accent)] opacity-55 group-hover:opacity-100 transition-opacity duration-300" fill="none" aria-hidden="true">
      <circle cx="32" cy="20" r="15" stroke="currentColor" strokeWidth="1" opacity="0.6" />
      <circle cx="32" cy="20" r="8" stroke="var(--color-primary)" strokeWidth="1.2" />
      <circle cx="32" cy="20" r="2.2" fill="var(--color-primary)" />
      <line x1="32" y1="20" x2="43" y2="11" stroke="var(--color-primary)" strokeWidth="1.5" className="origin-[32px_20px] transition-transform duration-500 group-hover:rotate-45" />
    </svg>
  );
}

export default function Home() {
  const { t } = useTranslation();
  const [pathsRef, pathsVisible] = useReveal();
  const [matrixRef, matrixVisible] = useReveal();
  const [benefitsRef, benefitsVisible] = useReveal();

  return (
    <div className="space-y-16 sm:space-y-24">
      {/* Flagship Hero: 3D Cryptographic Lattice + Multi-Plane Gyroscope Emblem */}
      <section className="relative pt-4 sm:pt-6 lg:pt-8 pb-4">
        <div
          className="zd-hero-grid absolute -inset-x-4 sm:-inset-x-6 lg:-inset-x-8 -top-8 bottom-0 pointer-events-none"
          aria-hidden="true"
        />
        <CryptoCanvasBackdrop />

        {/* Corner circuit trace vectors echoing the logo artwork */}
        <svg
          className="hidden sm:block absolute -top-2 -start-4 lg:-start-8 w-56 h-24 pointer-events-none opacity-50"
          viewBox="0 0 224 96"
          fill="none"
          aria-hidden="true"
        >
          <path d="M0 18 H88 L112 42 H178" stroke="var(--color-primary)" strokeWidth="1" />
          <circle cx="178" cy="42" r="2.5" fill="var(--color-primary)" />
          <path d="M0 44 H54 L70 60 H112" stroke="var(--color-accent)" strokeWidth="1" />
          <circle cx="112" cy="60" r="2" fill="var(--color-accent)" />
        </svg>

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 text-start space-y-6 zd-fade-up">
            <div className="inline-flex flex-col gap-2">
              <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[var(--color-primary)]">
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t('app.processedLocally')}</span>
              </div>
              <span className="zd-trace-line h-px w-full max-w-[220px] opacity-85" aria-hidden="true" />
            </div>

            <h1 className="text-display text-[var(--color-text)] ltr:max-w-[16ch]">
              {t('home.heroTitle')}
            </h1>

            <p className="text-base sm:text-lg text-[var(--color-text-muted)] leading-relaxed max-w-xl">
              {t('home.heroSubtitle', { count: ALGORITHMS.length })}
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
              <Link to="/algorithms/caesar/try">
                <Button variant="primary" size="lg" iconEnd={ArrowRight} fullWidth className="sm:w-auto">
                  {t('home.ctaPrimary')}
                </Button>
              </Link>
              <Link to="/algorithms">
                <Button variant="secondary" size="lg" fullWidth className="sm:w-auto">
                  {t('home.ctaSecondary', { count: ALGORITHMS.length })}
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <HeroInstrument />
          </div>
        </div>
      </section>

      {/* Four Learning Paths — Interactive 3D Spotlight Plates with Cipher Motifs */}
      <section
        ref={pathsRef}
        className={cn('space-y-6 zd-reveal', pathsVisible && 'zd-reveal-visible')}
      >
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-h2 text-[var(--color-text)]">{t('home.pathsTitle')}</h2>
          <span className="hidden sm:block zd-trace-line h-px w-28 opacity-65 mb-2" aria-hidden="true" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {PATHS.map((p, idx) => {
            const Icon = p.icon;
            return (
              <Link
                key={p.key}
                to={p.to}
                className="group block rounded-[var(--radius-card)] focus-visible:outline-2"
                style={{ transitionDelay: `${idx * 65}ms` }}
              >
                <SpotlightCard className="h-full gap-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="inline-flex items-center justify-center w-10 h-10 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-inset)] text-[var(--color-primary)] group-hover:border-[var(--color-primary)]/60 transition-colors">
                      <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                    </div>
                    <PathMotif type={p.key} />
                  </div>

                  <div className="space-y-1.5 flex-1">
                    <span
                      aria-hidden="true"
                      className="block font-mono text-[11px] font-semibold text-[var(--color-text-muted)] group-hover:text-[var(--color-primary)] transition-colors ltr-island"
                    >
                      {p.num}
                    </span>
                    <h3 className="text-h3 text-[var(--color-text)] group-hover:text-[var(--color-primary)] transition-colors">
                      {t(`home.paths.${p.key}.title`)}
                    </h3>
                    <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">
                      {t(`home.paths.${p.key}.description`, { count: ALGORITHMS.length })}
                    </p>
                  </div>

                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-primary)] pt-3 border-t border-[var(--color-border-subtle)]">
                    <span>{t('common.open')}</span>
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
      </section>

      {/* Algorithm Cryptographic Matrix Stage */}
      <section
        ref={matrixRef}
        className={cn('space-y-6 zd-reveal', matrixVisible && 'zd-reveal-visible')}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h2 className="text-h2 text-[var(--color-text)]">
            {t('home.chipsTitle', { count: ALGORITHMS.length })}
          </h2>
          <Link
            to="/algorithms"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-primary)] hover:underline"
          >
            <span>{t('home.ctaSecondary', { count: ALGORITHMS.length })}</span>
            <ArrowRight className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {ALGORITHMS.map((alg, idx) => (
            <Link
              key={alg.id}
              to={`/algorithms/${alg.id}/try`}
              className="group block rounded-[var(--radius-control)] focus-visible:outline-2"
            >
              <SpotlightCard
                tilt={false}
                className="rounded-[var(--radius-control)] px-4 py-3.5 sm:px-5 sm:py-4"
              >
                <div className="flex items-center justify-between gap-3 w-full">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      aria-hidden="true"
                      className="font-mono text-[11px] font-semibold text-[var(--color-text-muted)] group-hover:text-[var(--color-primary)] transition-colors shrink-0 ltr-island"
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="text-sm font-semibold text-[var(--color-text)] group-hover:text-[var(--color-primary)] transition-colors truncate">
                      {t(alg.nameKey)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <StatusBadge status={alg.status} />
                    <ArrowRight
                      className="w-3.5 h-3.5 text-[var(--color-primary)] opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 rtl:rotate-180 rtl:translate-x-1 rtl:group-hover:translate-x-0 transition-all duration-150 hidden sm:block"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </SpotlightCard>
            </Link>
          ))}
        </div>
      </section>

      {/* Three Benefit Pillars — Open Architectural Triad */}
      <section
        ref={benefitsRef}
        className={cn(
          'relative space-y-8 pt-8 pb-6 zd-reveal',
          benefitsVisible && 'zd-reveal-visible'
        )}
      >
        <div className="zd-trace-line absolute top-0 inset-x-0 h-px opacity-65" aria-hidden="true" />
        <h2 className="text-h2 text-[var(--color-text)]">{t('home.benefitsTitle')}</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-0 md:divide-x rtl:md:divide-x-reverse divide-[var(--color-border-subtle)]">
          {BENEFITS.map((b, idx) => {
            const Icon = b.icon;
            return (
              <div
                key={b.key}
                className={`group space-y-3.5 ${idx === 0 ? 'md:pe-8' : idx === 1 ? 'md:px-8' : 'md:ps-8'}`}
              >
                <div className="inline-flex items-center justify-center w-10 h-10 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-primary)] shadow-[0_4px_16px_-6px_var(--color-glow-primary)] transition-transform duration-200 group-hover:-translate-y-0.5">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="text-h3 text-[var(--color-text)]">{t(`home.benefits.${b.key}.title`)}</h3>
                <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">
                  {t(`home.benefits.${b.key}.description`)}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
