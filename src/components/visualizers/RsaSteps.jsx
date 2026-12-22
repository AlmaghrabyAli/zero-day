import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import rsa from '../../crypto/rsa.js';
import { Input } from '../ui/Input.jsx';
import { StepPlayer } from './StepPlayer.jsx';
import { ErrorMessage } from '../ui/ErrorMessage.jsx';

export function RsaSteps() {
  const { t } = useTranslation();
  const [p, setP] = useState(61);
  const [q, setQ] = useState(53);
  const [e, setE] = useState(17);
  const [sample, setSample] = useState('A');

  const steps = useMemo(() => rsa.steps(sample, { p, q, e }), [sample, p, q, e]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Input
          id="viz-rsa-p"
          label={t('fields.rsa.p.label')}
          type="number"
          mono
          dir="ltr"
          value={p}
          onChange={(ev) => setP(Number(ev.target.value))}
        />
        <Input
          id="viz-rsa-q"
          label={t('fields.rsa.q.label')}
          type="number"
          mono
          dir="ltr"
          value={q}
          onChange={(ev) => setQ(Number(ev.target.value))}
        />
        <Input
          id="viz-rsa-e"
          label={t('fields.rsa.e.label')}
          type="number"
          mono
          dir="ltr"
          value={e}
          onChange={(ev) => setE(Number(ev.target.value))}
        />
        <Input
          id="viz-rsa-sample"
          label={t('visualizer.rsaSampleLabel')}
          mono
          dir="ltr"
          value={sample}
          onChange={(ev) => setSample(ev.target.value.slice(0, 6))}
        />
      </div>

      {steps.length === 0 ? (
        <ErrorMessage variant="error" message={t('errors.rsa.primes')} />
      ) : (
        <StepPlayer
          steps={steps}
          getExplanation={(step) => (step ? t(step.labelKey) : '')}
          renderStage={(step, activeIdx, allSteps) => (
            <div className="space-y-3 ltr-island">
              <p className="text-xs font-medium text-[var(--color-text-muted)]">
                {t('visualizer.rsaSampleTitle')}
              </p>
              <div className="space-y-2">
                {allSteps.map((s, idx) => (
                  <div
                    key={s.id}
                    className={`p-3.5 rounded-[var(--radius-control)] border font-mono text-sm transition-colors duration-150 ${
                      idx === activeIdx
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary-tint)] text-[var(--color-text)] font-semibold'
                        : idx < activeIdx
                        ? 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)]'
                        : 'border-[var(--color-border)]/40 bg-transparent text-[var(--color-text-muted)]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span>{s.formula}</span>
                      {s.char ? (
                        <span className="text-xs text-[var(--color-primary)]">'{s.char}'</span>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        />
      )}
    </div>
  );
}
