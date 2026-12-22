import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, Sigma } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useStepPlayer } from '../../hooks/useStepPlayer.js';
import { IconButton } from '../ui/IconButton.jsx';
import { Button } from '../ui/Button.jsx';
import { cn } from '../../utils/cn.js';

export function StepPlayer({
  steps = [],
  renderStage,
  getExplanation,
  getMath,
  getSrSummary,
  resetKey = '',
  baseDelayMs = 950,
  className = '',
}) {
  const { t } = useTranslation();
  const player = useStepPlayer(steps.length, baseDelayMs);
  const [showMath, setShowMath] = useState(false);

  useEffect(() => {
    player.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey]);

  const currentStep = steps[player.index] || null;

  if (!steps.length) return null;

  const explanation = getExplanation ? getExplanation(currentStep, player.index) : null;
  const mathContent = getMath ? getMath(currentStep, player.index) : null;
  const srSummary = getSrSummary ? getSrSummary(currentStep, player.index, steps.length) : null;

  return (
    <div className={cn('space-y-4', className)}>
      {explanation ? (
        <div
          aria-live="polite"
          className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-sm sm:text-base text-[var(--color-text)] leading-relaxed"
        >
          <p className="min-w-0 flex-1">{explanation}</p>
          {getMath ? (
            <button
              type="button"
              onClick={() => setShowMath((v) => !v)}
              aria-pressed={showMath}
              className={cn(
                'inline-flex items-center gap-1.5 shrink-0 self-start px-3 py-1.5 rounded-[var(--radius-control)] border text-xs font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer',
                showMath
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary-tint)] text-[var(--color-primary)]'
                  : 'border-[var(--color-border)] bg-[var(--color-surface-raised)] text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
              )}
            >
              <Sigma className="w-3.5 h-3.5" aria-hidden="true" />
              {showMath ? t('visualizer.hideMath') : t('visualizer.showMath')}
            </button>
          ) : null}
        </div>
      ) : null}

      {showMath && mathContent ? (
        <div className="rounded-[var(--radius-control)] border border-[var(--color-primary)]/35 bg-[var(--color-primary-tint)]/55 px-4 py-2.5 font-mono text-xs sm:text-sm text-[var(--color-text)] ltr-island overflow-x-auto">
          {mathContent}
        </div>
      ) : null}

      <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface-raised)] p-4 sm:p-7 overflow-hidden">
        {srSummary ? <span className="sr-only">{srSummary}</span> : null}
        {renderStage ? renderStage(currentStep, player.index, steps) : null}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3 sm:px-4">
        <div className="flex items-center gap-1.5">
          <IconButton
            icon={ChevronLeft}
            label={t('common.back')}
            variant="secondary"
            disabled={player.index <= 0}
            onClick={player.back}
            className="rtl:rotate-180"
          />
          <Button
            variant="primary"
            icon={player.playing ? Pause : Play}
            onClick={player.togglePlay}
            className="min-w-[112px]"
          >
            {player.playing ? t('visualizer.pause') : t('visualizer.play')}
          </Button>
          <IconButton
            icon={ChevronRight}
            label={t('common.next')}
            variant="secondary"
            disabled={player.index >= steps.length - 1}
            onClick={player.next}
            className="rtl:rotate-180"
          />
        </div>

        <div className="flex-1 flex items-center gap-3 min-w-0">
          <input
            type="range"
            min={0}
            max={Math.max(0, steps.length - 1)}
            value={player.index}
            onChange={(e) => {
              player.pause();
              player.seek(Number(e.target.value));
            }}
            aria-label={t('visualizer.scrubberLabel')}
            className="flex-1 accent-[var(--color-primary)] h-2 cursor-pointer"
          />
          <span className="text-xs sm:text-sm font-mono text-[var(--color-text-muted)] whitespace-nowrap shrink-0 ltr-island">
            {t('visualizer.stepCounter', { current: player.index + 1, total: steps.length })}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {[1, 2].map((spd) => (
            <button
              key={spd}
              type="button"
              onClick={() => player.setSpeed(spd)}
              aria-pressed={player.speed === spd}
              className={cn(
                'h-9 px-3 rounded-[var(--radius-control)] text-xs font-semibold font-mono border transition-colors duration-150 ltr-island',
                player.speed === spd
                  ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)] border-[var(--color-primary)]'
                  : 'bg-transparent text-[var(--color-text-muted)] border-[var(--color-border)] hover:bg-[var(--color-surface-raised)]'
              )}
            >
              {spd}x
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
