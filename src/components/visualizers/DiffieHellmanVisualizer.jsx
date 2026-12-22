import { useMemo, useState } from 'react';
import { ArrowLeftRight, CheckCircle2, Eye, Lock, RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { diffieHellmanSteps } from '../../crypto/diffieHellman.js';
import { Input } from '../ui/Input.jsx';
import { Button } from '../ui/Button.jsx';
import { ErrorMessage } from '../ui/ErrorMessage.jsx';
import { StepPlayer } from './StepPlayer.jsx';
import { cn } from '../../utils/cn.js';

const DEFAULT_PARAMS = { p: '23', g: '5', a: '6', b: '15' };

export function DiffieHellmanVisualizer() {
  const { t } = useTranslation();
  const [params, setParams] = useState(DEFAULT_PARAMS);

  const steps = useMemo(() => diffieHellmanSteps(params), [params]);
  const isValid = steps.length > 0;

  const handleField = (field) => (e) => {
    setParams((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleExample = () => setParams(DEFAULT_PARAMS);

  const getExplanation = (step) => {
    if (!step) return '';
    if (step.phase === 'agree') return t('visualizer.dhExplainAgree', step);
    if (step.phase === 'aliceSecret') return t('visualizer.dhExplainAliceSecret', step);
    if (step.phase === 'bobSecret') return t('visualizer.dhExplainBobSecret', step);
    if (step.phase === 'computePublic') return t('visualizer.dhExplainComputePublic', step);
    if (step.phase === 'exchange') return t('visualizer.dhExplainExchange', step);
    if (step.phase === 'computeShared') return t('visualizer.dhExplainComputeShared', step);
    return t('visualizer.dhExplainMatch', step);
  };

  const getMath = (step) => (step ? step.formula : '');

  return (
    <div className="space-y-5">
      <div className="rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-sm text-[var(--color-text)]">
        {t('visualizer.dhToyNotice')}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 items-end">
        <Input
          id="viz-dh-p"
          label={t('fields.dh.p.label')}
          value={params.p}
          onChange={handleField('p')}
          mono
          dir="ltr"
        />
        <Input
          id="viz-dh-g"
          label={t('fields.dh.g.label')}
          value={params.g}
          onChange={handleField('g')}
          mono
          dir="ltr"
        />
        <Input
          id="viz-dh-a"
          label={t('fields.dh.a.label')}
          value={params.a}
          onChange={handleField('a')}
          mono
          dir="ltr"
        />
        <Input
          id="viz-dh-b"
          label={t('fields.dh.b.label')}
          value={params.b}
          onChange={handleField('b')}
          mono
          dir="ltr"
        />
        <Button variant="secondary" icon={RotateCcw} onClick={handleExample} className="col-span-2 lg:col-span-1">
          {t('visualizer.tryExample')}
        </Button>
      </div>

      {!isValid ? <ErrorMessage message={t('errors.dh.values')} /> : null}

      {isValid ? (
        <StepPlayer
          steps={steps}
          resetKey={`${params.p}|${params.g}|${params.a}|${params.b}`}
          getExplanation={getExplanation}
          getMath={getMath}
          getSrSummary={(_s, idx, total) =>
            t('visualizer.dhSrSummary', { current: idx + 1, total })
          }
          renderStage={(step) => (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
                {/* Alice Column */}
                <div
                  className={cn(
                    'rounded-[var(--radius-card)] border p-4 space-y-3 bg-[var(--color-surface)]',
                    step.phase === 'aliceSecret' || step.phase === 'match'
                      ? 'border-[var(--color-primary)]'
                      : 'border-[var(--color-border)]'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[var(--color-text)]">
                      {t('visualizer.dhAlice')}
                    </h3>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[var(--radius-control)] bg-[var(--color-surface-inset)] text-[11px] font-medium text-[var(--color-text-muted)]">
                      <Lock className="w-3 h-3" aria-hidden="true" />
                      {t('visualizer.dhPrivateBadge')}
                    </span>
                  </div>

                  <div className="space-y-2 text-xs sm:text-sm">
                    <div className="rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] border border-[var(--color-border-subtle)] px-3 py-2 flex items-center justify-between gap-2 font-mono ltr-island">
                      <span className="text-[var(--color-text-muted)]">p, g</span>
                      <strong>{step.p}, {step.g}</strong>
                    </div>

                    {step.showAliceSecret ? (
                      <div className="rounded-[var(--radius-control)] bg-[var(--color-primary-tint)] border border-[var(--color-primary)]/40 px-3 py-2 flex items-center justify-between gap-2">
                        <span className="text-[var(--color-primary)]">{t('visualizer.dhSecretLabel')} <span className="font-mono ltr-island">a</span></span>
                        <strong className="font-mono ltr-island text-[var(--color-primary)]">{step.a}</strong>
                      </div>
                    ) : null}

                    {step.showAOnAlice ? (
                      <div className="rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] border border-[var(--color-border)] px-3 py-2 font-mono ltr-island">
                        <div className="text-[11px] text-[var(--color-text-muted)]">
                          A = {step.g}^{step.a} mod {step.p}
                        </div>
                        <div className="font-bold text-[var(--color-accent)]">A = {step.A}</div>
                      </div>
                    ) : null}

                    {step.showAliceShared ? (
                      <div className="rounded-[var(--radius-control)] bg-[var(--color-status-secure)]/12 border border-[var(--color-status-secure)]/45 px-3 py-2 font-mono ltr-island">
                        <div className="text-[11px] text-[var(--color-text-muted)]">
                          s = {step.B}^{step.a} mod {step.p}
                        </div>
                        <div className="font-bold text-[var(--color-status-secure)] text-base">
                          s = {step.sharedAlice}
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>

                {/* Public Channel (Eve) */}
                <div
                  className={cn(
                    'rounded-[var(--radius-card)] border border-dashed p-4 space-y-3 bg-[var(--color-surface-inset)]',
                    step.phase === 'agree' || step.phase === 'exchange'
                      ? 'border-[var(--color-accent)]'
                      : 'border-[var(--color-border)]'
                  )}
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--color-accent)]">
                    <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t('visualizer.dhPublic')}</span>
                  </div>

                  <div className="space-y-2 font-mono text-xs sm:text-sm ltr-island">
                    <div className="rounded-[var(--radius-control)] bg-[var(--color-surface)] border border-[var(--color-border)] px-3 py-2 flex justify-between">
                      <span className="text-[var(--color-text-muted)]">p</span>
                      <strong>{step.p}</strong>
                    </div>
                    <div className="rounded-[var(--radius-control)] bg-[var(--color-surface)] border border-[var(--color-border)] px-3 py-2 flex justify-between">
                      <span className="text-[var(--color-text-muted)]">g</span>
                      <strong>{step.g}</strong>
                    </div>

                    {step.showAInPublic && step.showBInPublic ? (
                      <div className="space-y-2 pt-1">
                        <div className="flex items-center justify-center gap-1.5 text-[var(--color-accent)]">
                          <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
                        </div>
                        <div className="rounded-[var(--radius-control)] bg-[var(--color-surface)] border border-[var(--color-accent)]/40 px-3 py-2 flex justify-between">
                          <span className="text-[var(--color-text-muted)]">A (Alice → Bob)</span>
                          <strong className="text-[var(--color-accent)]">{step.A}</strong>
                        </div>
                        <div className="rounded-[var(--radius-control)] bg-[var(--color-surface)] border border-[var(--color-accent)]/40 px-3 py-2 flex justify-between">
                          <span className="text-[var(--color-text-muted)]">B (Bob → Alice)</span>
                          <strong className="text-[var(--color-accent)]">{step.B}</strong>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>

                {/* Bob Column */}
                <div
                  className={cn(
                    'rounded-[var(--radius-card)] border p-4 space-y-3 bg-[var(--color-surface)]',
                    step.phase === 'bobSecret' || step.phase === 'match'
                      ? 'border-[var(--color-primary)]'
                      : 'border-[var(--color-border)]'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[var(--color-text)]">
                      {t('visualizer.dhBob')}
                    </h3>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[var(--radius-control)] bg-[var(--color-surface-inset)] text-[11px] font-medium text-[var(--color-text-muted)]">
                      <Lock className="w-3 h-3" aria-hidden="true" />
                      {t('visualizer.dhPrivateBadge')}
                    </span>
                  </div>

                  <div className="space-y-2 text-xs sm:text-sm">
                    <div className="rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] border border-[var(--color-border-subtle)] px-3 py-2 flex items-center justify-between gap-2 font-mono ltr-island">
                      <span className="text-[var(--color-text-muted)]">p, g</span>
                      <strong>{step.p}, {step.g}</strong>
                    </div>

                    {step.showBobSecret ? (
                      <div className="rounded-[var(--radius-control)] bg-[var(--color-primary-tint)] border border-[var(--color-primary)]/40 px-3 py-2 flex items-center justify-between gap-2">
                        <span className="text-[var(--color-primary)]">{t('visualizer.dhSecretLabel')} <span className="font-mono ltr-island">b</span></span>
                        <strong className="font-mono ltr-island text-[var(--color-primary)]">{step.b}</strong>
                      </div>
                    ) : null}

                    {step.showBOnBob ? (
                      <div className="rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] border border-[var(--color-border)] px-3 py-2 font-mono ltr-island">
                        <div className="text-[11px] text-[var(--color-text-muted)]">
                          B = {step.g}^{step.b} mod {step.p}
                        </div>
                        <div className="font-bold text-[var(--color-accent)]">B = {step.B}</div>
                      </div>
                    ) : null}

                    {step.showBobShared ? (
                      <div className="rounded-[var(--radius-control)] bg-[var(--color-status-secure)]/12 border border-[var(--color-status-secure)]/45 px-3 py-2 font-mono ltr-island">
                        <div className="text-[11px] text-[var(--color-text-muted)]">
                          s = {step.A}^{step.b} mod {step.p}
                        </div>
                        <div className="font-bold text-[var(--color-status-secure)] text-base">
                          s = {step.sharedBob}
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>

              {step.phase === 'match' && step.match ? (
                <div className="flex items-center justify-center gap-2 rounded-[var(--radius-control)] border border-[var(--color-status-secure)]/50 bg-[var(--color-status-secure)]/12 px-4 py-3 text-sm font-semibold text-[var(--color-status-secure)]">
                  <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span className="ltr-island font-mono">
                    {t('visualizer.dhSharedLabel')}: {step.sharedAlice} = {step.sharedBob}
                  </span>
                </div>
              ) : null}
            </div>
          )}
        />
      ) : null}
    </div>
  );
}
