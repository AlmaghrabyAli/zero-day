import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowRight,
  Binary,
  Cog,
  Fingerprint,
  Grid3x3,
  Handshake,
  HelpCircle,
  KeyRound,
  LockKeyhole,
  Replace,
  Search,
  ShieldAlert,
  ShieldCheck,
  Shuffle,
  Table,
  Waves,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ALGORITHMS, ALGORITHM_CATEGORIES } from '../data/algorithms.js';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { SpotlightCard } from '../components/ui/SpotlightCard.jsx';
import { StatusBadge } from '../components/ui/StatusBadge.jsx';
import { CategoryChip } from '../components/ui/CategoryChip.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { Tooltip } from '../components/ui/Tooltip.jsx';

const ICON_MAP = {
  ArrowLeftRight,
  Replace,
  KeyRound,
  Grid3x3,
  Waves,
  Table,
  Binary,
  Shuffle,
  Cog,
  ShieldAlert,
  ShieldCheck,
  LockKeyhole,
  Handshake,
  Fingerprint,
};

export default function Algorithms() {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALGORITHMS.filter((alg) => {
      if (category !== 'all' && alg.category !== category) return false;
      if (!q) return true;
      const name = t(alg.nameKey).toLowerCase();
      const cat = t(`categories.${alg.category}`).toLowerCase();
      const tech = alg.technique ? t(`techniques.${alg.technique}`).toLowerCase() : '';
      const status = t(`status.${alg.status}`).toLowerCase();
      return (
        alg.id.includes(q) ||
        name.includes(q) ||
        cat.includes(q) ||
        tech.includes(q) ||
        status.includes(q)
      );
    });
  }, [query, category, t]);

  return (
    <div className="space-y-8">
      <PageHeader
        title={t('pages.algorithms.title')}
        subtitle={t('pages.algorithms.subtitle', { count: ALGORITHMS.length })}
        actions={
          <Tooltip content={t('catalog.badgeHelpText')}>
            <button
              type="button"
              aria-label={t('catalog.badgeHelpLabel')}
              className="inline-flex items-center gap-1.5 h-11 sm:h-10 px-3 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:border-[var(--color-primary-border-hover)] transition-colors"
            >
              <HelpCircle className="w-4 h-4" aria-hidden="true" />
              <span>{t('catalog.badgeHelpLabel')}</span>
            </button>
          </Tooltip>
        }
      />

      {/* Curated reference toolbar */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:max-w-md">
            <Search
              className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-[var(--color-text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label={t('catalog.searchLabel')}
              placeholder={t('catalog.searchPlaceholder')}
              className="h-11 w-full rounded-[var(--radius-control)] ps-11 pe-4 text-base bg-[var(--color-input-bg)] text-[var(--color-text)] border border-[var(--color-border)] placeholder:text-[var(--color-text-muted)]/60 focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 transition-[border-color,box-shadow] duration-150"
            />
          </div>
          <span className="text-sm font-medium text-[var(--color-text-muted)] shrink-0">
            {t('catalog.resultCount', { count: filtered.length })}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {ALGORITHM_CATEGORIES.map((cat) => (
            <CategoryChip
              key={cat.id}
              label={t(cat.labelKey)}
              active={category === cat.id}
              onClick={() => setCategory(cat.id)}
            />
          ))}
        </div>
      </div>

      {/* Results grid or EmptyState */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title={t('catalog.emptyTitle')}
          description={t('catalog.emptyDescription')}
          actionLabel={t('catalog.clearSearch')}
          onAction={() => {
            setQuery('');
            setCategory('all');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filtered.map((alg, idx) => {
            const Icon = ICON_MAP[alg.icon] || ShieldCheck;
            return (
              <Link
                key={alg.id}
                to={`/algorithms/${alg.id}/try`}
                className="group block rounded-[var(--radius-card)] focus-visible:outline-2 zd-fade-up"
                style={{ animationDelay: `${Math.min(idx * 35, 320)}ms` }}
              >
                <SpotlightCard className="h-full gap-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-11 h-11 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-inset)] flex items-center justify-center text-[var(--color-primary)] shrink-0 group-hover:border-[var(--color-primary)]/60 group-hover:shadow-[0_0_16px_-4px_var(--color-glow-primary)] transition-all duration-200">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <StatusBadge status={alg.status} />
                  </div>

                  <div className="space-y-1.5 flex-1">
                    <h2 className="text-h3 text-[var(--color-text)] group-hover:text-[var(--color-primary)] transition-colors">
                      {t(alg.nameKey)}
                    </h2>
                    <p className="text-sm text-[var(--color-text-muted)] leading-relaxed line-clamp-2">
                      {t(alg.descriptionKey)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-[var(--color-border-subtle)]">
                    <CategoryChip
                      label={
                        alg.technique
                          ? `${t(`categories.${alg.category}`)} · ${t(`techniques.${alg.technique}`)}`
                          : t(`categories.${alg.category}`)
                      }
                    />
                    <span className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--color-primary)]">
                      <span>{t('common.open')}</span>
                      <ArrowRight
                        className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </SpotlightCard>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
