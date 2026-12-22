import { useState } from 'react';
import { CheckCircle2, ChevronDown, Play, ShieldCheck, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { KNOWN_ANSWER_VECTORS, runAllKnownAnswerTests } from '../crypto/testVectors.js';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import { cn } from '../utils/cn.js';

export default function SelfTest() {
  const { t } = useTranslation();
  const [results, setResults] = useState(null);
  const [running, setRunning] = useState(false);
  const [expanded, setExpanded] = useState(() => new Set());

  const handleRunAll = async () => {
    setRunning(true);
    try {
      const out = await runAllKnownAnswerTests();
      setResults(out);
    } finally {
      setRunning(false);
    }
  };

  const toggleExpand = (id) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const passedCount = results ? results.filter((r) => r.passed).length : 0;
  const totalCount = KNOWN_ANSWER_VECTORS.length;
  const resultMap = new Map((results || []).map((r) => [r.id, r]));

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('pages.selfTest.title')}
        subtitle={t('pages.selfTest.subtitle', { count: KNOWN_ANSWER_VECTORS.length })}
        actions={
          <Button variant="primary" icon={Play} loading={running} onClick={handleRunAll}>
            {running ? t('selfTest.running') : t('selfTest.runAll')}
          </Button>
        }
      />

      <Card raised className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {results ? (
              passedCount === totalCount ? (
                <CheckCircle2 className="w-5 h-5 text-[var(--color-status-secure)] shrink-0" aria-hidden="true" />
              ) : (
                <XCircle className="w-5 h-5 text-[var(--color-status-broken)] shrink-0" aria-hidden="true" />
              )
            ) : (
              <ShieldCheck className="w-5 h-5 text-[var(--color-primary)] shrink-0" aria-hidden="true" />
            )}
            <span className="text-base font-semibold text-[var(--color-text)]" aria-live="polite">
              {results
                ? t('selfTest.summaryPassed', { passed: passedCount, total: totalCount })
                : t('selfTest.summaryIdle', { count: totalCount })}
            </span>
          </div>
          <span className="text-xs text-[var(--color-text-muted)]">{t('app.processedLocally')}</span>
        </div>
        <ProgressBar
          value={results ? passedCount : 0}
          max={totalCount}
          label={t('pages.selfTest.title')}
          color={
            results
              ? passedCount === totalCount
                ? 'var(--color-status-secure)'
                : 'var(--color-status-broken)'
              : 'var(--color-primary)'
          }
        />
      </Card>

      {/* Single clean ruled vector ledger instead of separate card boxes */}
      <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] divide-y divide-[var(--color-border-subtle)] overflow-hidden">
        {KNOWN_ANSWER_VECTORS.map((vec, idx) => {
          const r = resultMap.get(vec.id);
          const isOpen = expanded.has(vec.id);
          return (
            <div key={vec.id}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggleExpand(vec.id)}
                className="flex items-center justify-between gap-4 w-full px-4 sm:px-5 py-4 text-start hover:bg-[var(--color-surface-raised)] transition-colors duration-150"
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <span
                    aria-hidden="true"
                    className="font-mono text-xs text-[var(--color-text-muted)] pt-1 shrink-0 ltr-island"
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-sm sm:text-base font-semibold text-[var(--color-text)]">{vec.name}</span>
                      {r ? (
                        <span
                          className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold px-2 py-0.5 rounded-[6px] border ltr-island"
                          style={{
                            color: r.passed ? 'var(--color-status-secure)' : 'var(--color-status-broken)',
                            backgroundColor: r.passed ? 'var(--color-status-secure-bg)' : 'var(--color-status-broken-bg)',
                            borderColor: r.passed ? 'var(--color-status-secure-border)' : 'var(--color-status-broken-border)',
                          }}
                        >
                          {r.passed ? (
                            <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                          ) : (
                            <XCircle className="w-3 h-3" aria-hidden="true" />
                          )}
                          {r.passed ? t('selfTest.pass') : t('selfTest.fail')}
                        </span>
                      ) : (
                        <span className="text-xs text-[var(--color-text-muted)]">{t('selfTest.pending')}</span>
                      )}
                    </div>
                    <p className="text-xs font-mono text-[var(--color-text-muted)] truncate mt-1 ltr-island">
                      {vec.inputSummary}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {r ? (
                    <span className="hidden sm:inline text-xs font-mono text-[var(--color-text-muted)] ltr-island">
                      {r.durationMs} ms
                    </span>
                  ) : null}
                  <ChevronDown
                    className={cn(
                      'w-4 h-4 text-[var(--color-text-muted)] transition-transform duration-150',
                      isOpen && 'rotate-180'
                    )}
                    aria-hidden="true"
                  />
                </div>
              </button>

              {isOpen ? (
                <div className="border-t border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] px-4 sm:px-5 py-4 space-y-2 text-xs sm:text-sm font-mono ltr-island">
                  <div>
                    <span className="text-[var(--color-text-muted)]">{t('selfTest.input')}: </span>
                    <span className="text-[var(--color-text)] break-all">{vec.inputSummary}</span>
                  </div>
                  <div>
                    <span className="text-[var(--color-text-muted)]">{t('selfTest.expected')}: </span>
                    <span className="text-[var(--color-text)] break-all">{vec.expected}</span>
                  </div>
                  <div>
                    <span className="text-[var(--color-text-muted)]">{t('selfTest.actual')}: </span>
                    <span
                      className="break-all"
                      style={{
                        color: r
                          ? r.passed
                            ? 'var(--color-status-secure)'
                            : 'var(--color-status-broken)'
                          : 'var(--color-text-muted)',
                      }}
                    >
                      {r ? r.actual : '—'}
                    </span>
                  </div>
                  {r ? (
                    <div>
                      <span className="text-[var(--color-text-muted)]">{t('selfTest.duration')}: </span>
                      <span className="text-[var(--color-text)]">{r.durationMs} ms</span>
                    </div>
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
