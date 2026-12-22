import { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { railFenceSteps } from '../../crypto/railFence.js';
import { toCodePoints } from '../../crypto/helpers/text.js';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';
import { Input } from '../ui/Input.jsx';
import { NumberStepper } from '../ui/NumberStepper.jsx';
import { Button } from '../ui/Button.jsx';
import { ErrorMessage } from '../ui/ErrorMessage.jsx';
import { StepPlayer } from './StepPlayer.jsx';
import { cn } from '../../utils/cn.js';

const MAX_CHARS = 16;
const DEFAULT_ENCRYPT = 'WEAREDISCOVEREDF';
const DEFAULT_DECRYPT = 'WREDFEAICVEEODSR';
const DEFAULT_RAILS = 3;

function formatChar(ch) {
  if (ch === ' ') return '␣';
  return ch;
}

export function RailFenceVisualizer() {
  const { t } = useTranslation();
  const { reducedMotion } = useReducedMotion();
  const [text, setText] = useState(DEFAULT_ENCRYPT);
  const [rails, setRails] = useState(DEFAULT_RAILS);
  const [decrypt, setDecrypt] = useState(false);

  const codePoints = useMemo(() => toCodePoints(text), [text]);
  const isTruncated = codePoints.length > MAX_CHARS;
  const effectiveText = useMemo(
    () => (isTruncated ? codePoints.slice(0, MAX_CHARS).join('') : text),
    [codePoints, isTruncated, text]
  );
  const effectiveLen = toCodePoints(effectiveText).length;
  const safeRails = Math.min(10, Math.max(2, Number(rails) || 3));
  const railsTooBig = effectiveLen > 0 && safeRails > effectiveLen;

  const steps = useMemo(() => {
    if (!effectiveLen || railsTooBig) return [];
    return railFenceSteps(effectiveText, { rails: safeRails }, decrypt);
  }, [effectiveText, effectiveLen, safeRails, decrypt, railsTooBig]);

  const handleExample = () => {
    setRails(DEFAULT_RAILS);
    setText(decrypt ? DEFAULT_DECRYPT : DEFAULT_ENCRYPT);
  };

  const handleDirectionChange = (nextDecrypt) => {
    setDecrypt(nextDecrypt);
    if (nextDecrypt && text === DEFAULT_ENCRYPT) setText(DEFAULT_DECRYPT);
    else if (!nextDecrypt && text === DEFAULT_DECRYPT) setText(DEFAULT_ENCRYPT);
  };

  const getExplanation = (step) => {
    if (!step) return '';
    if (step.phase === 'place') {
      return t('visualizer.railExplainPlace', {
        char: step.char === ' ' ? t('visualizer.railSpaceHint') : step.char,
        rail: step.activeRail + 1,
        col: step.activeCol + 1,
      });
    }
    if (step.phase === 'readRow') {
      return t('visualizer.railExplainReadRow', {
        rail: step.activeRail + 1,
        chars: step.rowChars.map(formatChar).join(''),
      });
    }
    if (step.phase === 'markPattern') {
      return t('visualizer.railExplainMark', {
        total: step.totalCols,
        rails: step.rails,
      });
    }
    if (step.phase === 'fillRow') {
      return t('visualizer.railExplainFillRow', {
        rail: step.activeRail + 1,
        chars: step.rowChars.map(formatChar).join(''),
      });
    }
    return t('visualizer.railExplainReadZigzag', {
      col: step.activeCol + 1,
      rail: step.activeRail + 1,
      char: step.char === ' ' ? t('visualizer.railSpaceHint') : step.char,
    });
  };

  const getMath = (step) => {
    if (!step) return '';
    const cycle = 2 * (step.rails - 1);
    if (step.phase === 'place' || step.phase === 'readZigzag') {
      const pos = step.activeCol % cycle;
      const railCalc = pos < step.rails ? pos : cycle - pos;
      return `col=${step.activeCol}, cycle=2*(${step.rails}-1)=${cycle}, pos=${pos} -> rail ${railCalc} (row ${railCalc + 1})`;
    }
    return `rails=${step.rails}, length=${step.totalCols}, activeRow=${step.activeRail + 1}, outputLen=${step.outputSoFar.length}`;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-end gap-4">
        <Input
          id="viz-rail-input"
          label={t('visualizer.railInputLabel')}
          value={text}
          onChange={(e) => setText(e.target.value)}
          mono
          dir="auto"
          className="flex-1"
        />
        <NumberStepper
          id="viz-rail-rails"
          label={t('visualizer.railRailsLabel')}
          value={safeRails}
          min={2}
          max={10}
          onChange={(v) => setRails(v)}
        />
        <div className="space-y-1.5 shrink-0">
          <span className="block text-xs font-medium text-[var(--color-text-muted)]">
            {t('visualizer.direction')}
          </span>
          <div
            role="group"
            aria-label={t('visualizer.direction')}
            className="inline-flex rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] p-0.5"
          >
            <button
              type="button"
              onClick={() => handleDirectionChange(false)}
              aria-pressed={!decrypt}
              className={cn(
                'px-3 h-9 rounded-[calc(var(--radius-control)-2px)] text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap',
                !decrypt
                  ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
              )}
            >
              {t('common.encrypt')}
            </button>
            <button
              type="button"
              onClick={() => handleDirectionChange(true)}
              aria-pressed={decrypt}
              className={cn(
                'px-3 h-9 rounded-[calc(var(--radius-control)-2px)] text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap',
                decrypt
                  ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
              )}
            >
              {t('common.decrypt')}
            </button>
          </div>
        </div>
        <Button variant="secondary" icon={RotateCcw} onClick={handleExample} className="shrink-0">
          {t('visualizer.tryExample')}
        </Button>
      </div>

      {isTruncated ? (
        <p className="text-xs text-[var(--color-text-muted)]">
          {t('visualizer.showingFirst', { max: MAX_CHARS })}
        </p>
      ) : null}

      {railsTooBig ? <ErrorMessage message={t('errors.railFence.rails')} /> : null}

      {!effectiveLen ? (
        <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface-raised)] p-8 text-center text-sm text-[var(--color-text-muted)]">
          {t('visualizer.emptyPrompt')}
        </div>
      ) : null}

      {steps.length > 0 ? (
        <StepPlayer
          steps={steps}
          resetKey={`${effectiveText}|${safeRails}|${decrypt}`}
          getExplanation={getExplanation}
          getMath={getMath}
          getSrSummary={(s, idx, total) =>
            t('visualizer.railSrSummary', { rails: s?.rails ?? safeRails, current: idx + 1, total })
          }
          renderStage={(step) => {
            const colW = 40;
            const rowH = 44;
            const padX = 20;
            const padY = 20;
            const labelW = 44;
            const svgW = step.totalCols * colW + padX * 2;
            const svgH = step.rails * rowH + padY * 2;

            const cellMap = new Map();
            step.cells.forEach((c) => cellMap.set(`${c.rail}-${c.col}`, c.char));

            const points = step.pattern
              .slice(0, step.phase === 'place' ? step.activeCol + 1 : step.totalCols)
              .map((rail, col) => {
                const x = padX + col * colW + colW / 2;
                const y = padY + rail * rowH + rowH / 2;
                return `${x},${y}`;
              })
              .join(' ');

            return (
              <div className="space-y-4">
                <div className="overflow-x-auto pb-2 ltr-island">
                  <div className="inline-flex items-start min-w-max">
                    <div
                      className="flex flex-col shrink-0 pr-2 text-xs font-mono text-[var(--color-text-muted)]"
                      style={{ width: labelW, paddingTop: padY }}
                    >
                      {Array.from({ length: step.rails }, (_, r) => {
                        const rowActive =
                          (step.phase === 'readRow' || step.phase === 'fillRow') &&
                          step.activeRail === r;
                        return (
                          <div
                            key={r}
                            style={{ height: rowH }}
                            className={cn(
                              'flex items-center justify-end',
                              rowActive ? 'text-[var(--color-primary)] font-bold' : ''
                            )}
                          >
                            R{r + 1}
                          </div>
                        );
                      })}
                    </div>

                    <div className="relative" style={{ width: svgW, height: svgH }}>
                      <svg
                        viewBox={`0 0 ${svgW} ${svgH}`}
                        className="absolute inset-0 w-full h-full pointer-events-none"
                        aria-hidden="true"
                      >
                        {Array.from({ length: step.rails }, (_, r) => {
                          const y = padY + r * rowH + rowH / 2;
                          const rowActive =
                            (step.phase === 'readRow' || step.phase === 'fillRow') &&
                            step.activeRail === r;
                          return (
                            <rect
                              key={r}
                              x={0}
                              y={y - rowH / 2 + 2}
                              width={svgW}
                              height={rowH - 4}
                              rx={6}
                              fill={rowActive ? 'var(--color-primary-tint)' : 'var(--color-surface)'}
                              stroke={rowActive ? 'var(--color-primary)' : 'var(--color-border-subtle)'}
                              strokeWidth={rowActive ? 1.5 : 1}
                            />
                          );
                        })}
                        {points ? (
                          <polyline
                            points={points}
                            fill="none"
                            stroke="var(--color-primary)"
                            strokeWidth="2"
                            strokeOpacity="0.55"
                            strokeLinejoin="round"
                            style={{ transition: reducedMotion ? 'none' : 'all 200ms ease-out' }}
                          />
                        ) : null}
                      </svg>

                      {Array.from({ length: step.totalCols }, (_, col) => {
                        const rail = step.pattern[col];
                        const val = cellMap.get(`${rail}-${col}`);
                        if (val === undefined) return null;
                        const isActiveCell = col === step.activeCol;
                        const isActiveRow =
                          (step.phase === 'readRow' || step.phase === 'fillRow') &&
                          rail === step.activeRail;
                        const x = padX + col * colW + colW / 2 - 15;
                        const y = padY + rail * rowH + rowH / 2 - 15;
                        return (
                          <div
                            key={col}
                            style={{
                              left: x,
                              top: y,
                              width: 30,
                              height: 30,
                              transition: reducedMotion ? 'none' : 'all 180ms ease-out',
                            }}
                            className={cn(
                              'absolute flex items-center justify-center rounded-[var(--radius-control)] border font-mono text-xs font-semibold',
                              isActiveCell
                                ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)] border-[var(--color-primary)] z-20'
                                : isActiveRow
                                ? 'bg-[var(--color-accent)] text-[var(--color-on-primary)] border-[var(--color-accent)] z-10'
                                : val === '·'
                                ? 'bg-[var(--color-surface-inset)] text-[var(--color-text-muted)] border-[var(--color-border)]'
                                : 'bg-[var(--color-surface-raised)] text-[var(--color-text)] border-[var(--color-border)]'
                            )}
                          >
                            {formatChar(val)}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-xs font-medium text-[var(--color-text-muted)]">
                    {t('visualizer.outputSoFar')}
                  </span>
                  <div className="min-h-[38px] rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-inset)] px-3 py-2 font-mono text-sm text-[var(--color-text)] break-all ltr-island">
                    {step.outputSoFar ? step.outputSoFar.replace(/ /g, '␣') : '—'}
                  </div>
                </div>
              </div>
            );
          }}
        />
      ) : null}
    </div>
  );
}
