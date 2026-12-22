import { useMemo, useState } from 'react';
import { Copy, KeyRound, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { caesarBruteForce } from '../crypto/attackLab.js';
import { copyToClipboard } from '../utils/clipboard.js';
import { useToast } from '../hooks/useToast.js';
import { Breadcrumbs } from '../components/layout/Breadcrumbs.jsx';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Textarea } from '../components/ui/Textarea.jsx';
import { Button } from '../components/ui/Button.jsx';
import { ErrorMessage } from '../components/ui/ErrorMessage.jsx';
import { ExampleButton } from '../components/cipher/ExampleButton.jsx';
import { cn } from '../utils/cn.js';

export default function CaesarBruteForce() {
  const { t } = useTranslation();
  const { showToast } = useToast();

  const [input, setInput] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [running, setRunning] = useState(false);

  const handleCrack = async (e) => {
    if (e) e.preventDefault();
    setError(null);
    setRunning(true);
    try {
      const res = await caesarBruteForce(input);
      if (res.ok) {
        setResult(res);
      } else {
        setResult(null);
        setError(t(res.errorKey));
      }
    } finally {
      setRunning(false);
    }
  };

  const handleExample = () => {
    setInput(t('attackLab.caesar.example'));
    setError(null);
    setResult(null);
  };

  const handleCopy = async (text) => {
    const ok = await copyToClipboard(text);
    showToast(ok ? t('common.copied') : t('common.copyFailed'), ok ? 'success' : 'error');
  };

  const bestCandidate = result?.candidates?.find((c) => c.isBest) || null;
  const maxChi = useMemo(() => {
    if (!result?.candidates?.length) return 1;
    return Math.max(...result.candidates.map((c) => Number(c.chiSquare) || 0), 1);
  }, [result]);

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: t('nav.attackLab'), to: '/attack-lab' },
          { label: t('attackLab.tools.caesarBruteForce.title') },
        ]}
      />

      <PageHeader
        title={t('attackLab.tools.caesarBruteForce.title')}
        subtitle={t('attackLab.tools.caesarBruteForce.description')}
      />

      <Card>
        <form onSubmit={handleCrack} className="space-y-4">
          <Textarea
            id="attack-caesar-input"
            label={t('attackLab.caesar.inputLabel')}
            placeholder={t('attackLab.caesar.inputPlaceholder')}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              if (error) setError(null);
            }}
            onCopy={() => handleCopy(input)}
            onClear={() => {
              setInput('');
              setResult(null);
              setError(null);
            }}
            dir="ltr"
          />

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <Button type="submit" variant="primary" icon={KeyRound} loading={running}>
              {t('attackLab.caesar.crack')}
            </Button>
            <ExampleButton onClick={handleExample} />
          </div>
        </form>
      </Card>

      {error ? <ErrorMessage variant="error" message={error} /> : null}

      {bestCandidate ? (
        <div
          className="rounded-[var(--radius-card)] border border-[var(--color-status-secure-border)] p-5 sm:p-6 space-y-3"
          style={{ backgroundColor: 'var(--color-status-secure-bg)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[6px] text-[11px] font-semibold border border-[var(--color-status-secure-border)] text-[var(--color-status-secure)] bg-[var(--color-surface)]">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                {t('attackLab.caesar.looksLikeEnglish')}
              </span>
              <h2 className="text-h3 text-[var(--color-text)]">
                {t('attackLab.caesar.bestGuessTitle', { shift: bestCandidate.shift })}
              </h2>
            </div>
            <Button variant="secondary" icon={Copy} onClick={() => handleCopy(bestCandidate.text)}>
              {t('common.copy')}
            </Button>
          </div>
          <p className="rounded-[var(--radius-control)] border border-[var(--color-status-secure-border)]/60 bg-[var(--color-surface-inset)] p-4 font-mono text-base text-[var(--color-text)] break-words ltr-island">
            {bestCandidate.text}
          </p>
        </div>
      ) : null}

      {result?.candidates ? (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-h3 text-[var(--color-text)]">{t('attackLab.caesar.allCandidates')}</h2>
            <p className="text-xs text-[var(--color-text-muted)]">{t('attackLab.caesar.lowerBetter')}</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse min-w-[520px]">
              <thead>
                <tr className="border-b border-[var(--color-border)] text-xs font-semibold text-[var(--color-text-muted)]">
                  <th className="py-3 px-3 text-start">{t('attackLab.caesar.shiftCol')}</th>
                  <th className="py-3 px-3 text-start">{t('attackLab.caesar.textCol')}</th>
                  <th className="py-3 px-3 text-end">{t('attackLab.caesar.scoreCol')}</th>
                  <th className="py-3 px-3 text-end">
                    <span className="sr-only">{t('common.copy')}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {result.candidates.map((c) => {
                  const pct = Math.max(4, Math.min(100, Math.round(((Number(c.chiSquare) || 0) / maxChi) * 100)));
                  return (
                    <tr
                      key={c.shift}
                      className={cn(
                        'border-b border-[var(--color-border-subtle)] transition-colors hover:bg-[var(--color-surface-raised)]/50',
                        c.isBest && 'bg-[var(--color-status-secure-bg)]'
                      )}
                    >
                      <td className="py-3 px-3 font-mono font-semibold text-[var(--color-primary)] whitespace-nowrap ltr-island">
                        +{c.shift}
                      </td>
                      <td className="py-3 px-3 font-mono text-[var(--color-text)] break-words ltr-island">
                        <span>{c.text}</span>
                        {c.isBest ? (
                          <span className="ms-2 inline-flex items-center px-2 py-0.5 rounded-[6px] text-[11px] font-sans font-semibold border border-[var(--color-status-secure-border)] text-[var(--color-status-secure)] bg-[var(--color-surface)]">
                            {t('attackLab.caesar.looksLikeEnglish')}
                          </span>
                        ) : null}
                      </td>
                      <td className="py-3 px-3 text-end whitespace-nowrap ltr-island">
                        <div className="inline-flex items-center justify-end gap-2.5">
                          <span className="hidden sm:block w-14 h-1.5 rounded-full bg-[var(--color-surface-inset)] overflow-hidden" aria-hidden="true">
                            <span
                              className="block h-full rounded-full"
                              style={{
                                width: `${pct}%`,
                                backgroundColor: c.isBest ? 'var(--color-status-secure)' : 'var(--color-text-muted)',
                              }}
                            />
                          </span>
                          <span className="font-mono text-[var(--color-text-muted)] w-12 text-end">
                            {c.chiSquare}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-end">
                        <button
                          type="button"
                          onClick={() => handleCopy(c.text)}
                          aria-label={`${t('common.copy')} shift ${c.shift}`}
                          className="inline-flex items-center justify-center w-8 h-8 rounded-[var(--radius-control)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-raised)]"
                        >
                          <Copy className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
