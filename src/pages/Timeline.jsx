import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import timelineData from '../data/timeline.json';
import { getAlgorithmById } from '../data/algorithms.js';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Button } from '../components/ui/Button.jsx';
import { StatusBadge } from '../components/ui/StatusBadge.jsx';
import { cn } from '../utils/cn.js';

export default function Timeline() {
  const { t, i18n } = useTranslation();
  const [openId, setOpenId] = useState(timelineData[0]?.id || null);
  const lang = i18n.language === 'ar' ? 'ar' : 'en';

  return (
    <div className="space-y-8 max-w-3xl">
      <PageHeader title={t('pages.timeline.title')} subtitle={t('pages.timeline.subtitle')} />

      {/* Open editorial vertical chronology with luminous gradient spine */}
      <div className="relative space-y-2 ps-7 sm:ps-10 before:content-[''] before:absolute before:top-4 before:bottom-4 before:start-2.5 sm:before:start-3.5 before:w-px before:bg-[linear-gradient(180deg,var(--color-primary),var(--color-accent),var(--color-border))]">
        {timelineData.map((node) => {
          const isOpen = openId === node.id;
          const alg = getAlgorithmById(node.algorithmId);
          return (
            <div key={node.id} className="relative border-b border-[var(--color-border-subtle)] last:border-b-0">
              <span
                className={cn(
                  'absolute -start-[23px] sm:-start-[31px] top-6 w-3 h-3 rounded-full border-2 border-[var(--color-bg)] transition-all duration-200',
                  isOpen
                    ? 'bg-[var(--color-primary)] shadow-[0_0_0_4px_var(--color-primary-tint),0_0_12px_var(--color-primary)] scale-110'
                    : 'bg-[var(--color-border)]'
                )}
                aria-hidden="true"
              />

              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenId(isOpen ? null : node.id)}
                className="group flex items-start justify-between gap-4 w-full py-5 px-2 sm:px-3 rounded-[var(--radius-control)] text-start hover:bg-[var(--color-surface)]/70 transition-colors duration-150"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-xs font-bold text-[var(--color-primary)] ltr-island">
                      {node.year}
                    </span>
                    {alg ? <StatusBadge status={alg.status} /> : null}
                  </div>
                  <h2 className="text-h3 text-[var(--color-text)] group-hover:text-[var(--color-primary)] transition-colors">
                    {node.title[lang] || node.title.en}
                  </h2>
                  <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">
                    {node.summary[lang] || node.summary.en}
                  </p>
                </div>
                <ChevronDown
                  className={cn(
                    'w-4 h-4 shrink-0 text-[var(--color-text-muted)] mt-2 transition-transform duration-150',
                    isOpen && 'rotate-180 text-[var(--color-primary)]'
                  )}
                  aria-hidden="true"
                />
              </button>

              {isOpen ? (
                <div className="px-2 sm:px-3 pb-6 space-y-4">
                  <p className="text-sm sm:text-[0.95rem] text-[var(--color-text)] leading-relaxed max-w-2xl">
                    {node.detail[lang] || node.detail.en}
                  </p>
                  {alg ? (
                    <Link to={`/algorithms/${alg.id}/try`} className="inline-block">
                      <Button variant="secondary" iconEnd={ArrowRight}>
                        {t('timeline.openAlgorithm')}: {t(alg.nameKey)}
                      </Button>
                    </Link>
                  ) : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
