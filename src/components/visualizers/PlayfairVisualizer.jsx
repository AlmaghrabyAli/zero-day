import { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { playfairSteps } from '../../crypto/playfair.js';
import { normalizeLetters } from '../../crypto/helpers/text.js';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';
import { Input } from '../ui/Input.jsx';
import { Button } from '../ui/Button.jsx';
import { ErrorMessage } from '../ui/ErrorMessage.jsx';
import { StepPlayer } from './StepPlayer.jsx';
import { cn } from '../../utils/cn.js';

const MAX_CHARS = 16;
const DEFAULT_ENCRYPT = 'HIDE THE GOLD';
const DEFAULT_DECRYPT = 'BMODZBXDNABEKUDM';
const DEFAULT_KEY = 'PLAYFAIR EXAMPLE';

function DirectionToggle({ decrypt, onChange, t }) {
  return (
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
          onClick={() => onChange(false)}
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
          onClick={() => onChange(true)}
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
  );
}

export function PlayfairVisualizer() {
  const { t } = useTranslation();
  const { reducedMotion } = useReducedMotion();
  const [text, setText] = useState(DEFAULT_ENCRYPT);
  const [key, setKey] = useState(DEFAULT_KEY);
  const [decrypt, setDecrypt] = useState(false);

  const trimmedKey = String(key ?? '').trim();
  const keyValid = trimmedKey.length > 0 && /^[A-Za-z\s]+$/.test(trimmedKey) && normalizeLetters(trimmedKey, true).length > 0;
  const isTruncated = text.length > MAX_CHARS;
  const effectiveText = isTruncated ? text.slice(0, MAX_CHARS) : text;
  const hasLetters = normalizeLetters(effectiveText, true).length > 0;

  const steps = useMemo(() => {
    if (!keyValid || !hasLetters) return [];
    return playfairSteps(effectiveText, { key }, decrypt);
  }, [effectiveText, key, keyValid, hasLetters, decrypt]);

  const handleExample = () => {
    setKey(DEFAULT_KEY);
    setText(decrypt ? DEFAULT_DECRYPT : DEFAULT_ENCRYPT);
  };

  const handleDirectionChange = (nextDecrypt) => {
    setDecrypt(nextDecrypt);
    if (nextDecrypt && text === DEFAULT_ENCRYPT) setText(DEFAULT_DECRYPT);
    else if (!nextDecrypt && text === DEFAULT_DECRYPT) setText(DEFAULT_ENCRYPT);
  };

  const getExplanation = (step) => {
    if (!step) return '';
    if (step.type === 'grid') {
      return (
        t('visualizer.playfairExplainGrid', { key: step.keyRaw }) +
        (step.mergedJ ? t('visualizer.playfairExplainGridMerged') : '')
      );
    }
    if (step.type === 'normalize') {
      return (
        t('visualizer.playfairExplainNormalize', { pairs: step.pairs.join(' ') }) +
        (step.insertedX ? t('visualizer.playfairExplainNormalizeX') : '')
      );
    }
    if (step.rule === 'row') {
      return t('visualizer.playfairExplainPairRow', {
        a: step.inA,
        b: step.inB,
        row: step.posA.r + 1,
        dir: step.decrypt ? t('visualizer.playfairDirLeft') : t('visualizer.playfairDirRight'),
        outA: step.outA,
        outB: step.outB,
      });
    }
    if (step.rule === 'col') {
      return t('visualizer.playfairExplainPairCol', {
        a: step.inA,
        b: step.inB,
        col: step.posA.c + 1,
        dir: step.decrypt ? t('visualizer.playfairDirUp') : t('visualizer.playfairDirDown'),
        outA: step.outA,
        outB: step.outB,
      });
    }
    return t('visualizer.playfairExplainPairRect', {
      a: step.inA,
      b: step.inB,
      outA: step.outA,
      outB: step.outB,
    });
  };

  const getMath = (step) => {
    if (!step) return '';
    if (step.type === 'grid') {
      return `key("${step.keyRaw}") -> unique: "${step.keyUnique}" + remaining A-Z (I/J merged) -> 5x5 grid`;
    }
    if (step.type === 'normalize') {
      return `"${step.rawLetters}" -> [${step.pairs.join(', ')}]`;
    }
    const d = step.decrypt ? '-1' : '+1';
    if (step.rule === 'row') {
      return `Row ${step.posA.r + 1}: ${step.inA}(${step.posA.r},${step.posA.c}) -> (${step.outPosA.r},(${step.posA.c}${d}) mod 5) = ${step.outA} | ${step.inB}(${step.posB.r},${step.posB.c}) -> ${step.outB}`;
    }
    if (step.rule === 'col') {
      return `Col ${step.posA.c + 1}: ${step.inA}(${step.posA.r},${step.posA.c}) -> ((${step.posA.r}${d}) mod 5,${step.outPosA.c}) = ${step.outA} | ${step.inB}(${step.posB.r},${step.posB.c}) -> ${step.outB}`;
    }
    return `Rect: ${step.inA}(${step.posA.r},${step.posA.c}) & ${step.inB}(${step.posB.r},${step.posB.c}) -> ${step.outA}(${step.outPosA.r},${step.outPosA.c}) & ${step.outB}(${step.outPosB.r},${step.outPosB.c})`;
  };

  const keyLetterSet = useMemo(() => new Set(normalizeLetters(key, true).split('')), [key]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-end gap-4">
        <Input
          id="viz-playfair-input"
          label={t('visualizer.playfairInputLabel')}
          value={text}
          onChange={(e) => setText(e.target.value)}
          mono
          dir="ltr"
          className="flex-1"
        />
        <Input
          id="viz-playfair-key"
          label={t('visualizer.playfairKeyLabel')}
          value={key}
          onChange={(e) => setKey(e.target.value)}
          mono
          dir="ltr"
          className="flex-1"
        />
        <DirectionToggle decrypt={decrypt} onChange={handleDirectionChange} t={t} />
        <Button variant="secondary" icon={RotateCcw} onClick={handleExample} className="shrink-0">
          {t('visualizer.tryExample')}
        </Button>
      </div>

      {isTruncated ? (
        <p className="text-xs text-[var(--color-text-muted)]">
          {t('visualizer.showingFirst', { max: MAX_CHARS })}
        </p>
      ) : null}

      {!keyValid ? <ErrorMessage message={t('errors.playfair.key')} /> : null}

      {!hasLetters && keyValid ? (
        <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface-raised)] p-8 text-center text-sm text-[var(--color-text-muted)]">
          {t('visualizer.emptyPrompt')}
        </div>
      ) : null}

      {steps.length > 0 ? (
        <StepPlayer
          steps={steps}
          resetKey={`${effectiveText}|${key}|${decrypt}`}
          getExplanation={getExplanation}
          getMath={getMath}
          getSrSummary={(_s, idx, total) =>
            t('visualizer.playfairSrSummary', { current: idx + 1, total })
          }
          renderStage={(step) => {
            const isPair = step.type === 'pair';
            const minR = isPair ? Math.min(step.posA.r, step.posB.r) : 0;
            const maxR = isPair ? Math.max(step.posA.r, step.posB.r) : 0;
            const minC = isPair ? Math.min(step.posA.c, step.posB.c) : 0;
            const maxC = isPair ? Math.max(step.posA.c, step.posB.c) : 0;

            const cellSize = 48;
            const gap = 6;
            const gridSpan = 5 * cellSize + 4 * gap;
            const center = (idx) => idx * (cellSize + gap) + cellSize / 2;

            const ruleLabel = isPair
              ? step.rule === 'row'
                ? t('visualizer.playfairRuleRow')
                : step.rule === 'col'
                ? t('visualizer.playfairRuleCol')
                : t('visualizer.playfairRuleRect')
              : null;

            return (
              <div className="flex flex-col lg:flex-row items-center lg:items-start justify-center gap-8 ltr-island">
                <div className="space-y-3 overflow-x-auto max-w-full pb-1">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-medium text-[var(--color-text-muted)]">
                      {t('visualizer.playfairGridTitle')}
                    </span>
                    {ruleLabel ? (
                      <span className="text-xs font-mono px-2 py-0.5 rounded-[var(--radius-control)] border border-[var(--color-primary)]/40 bg-[var(--color-primary-tint)] text-[var(--color-primary)]">
                        {ruleLabel}
                      </span>
                    ) : null}
                  </div>

                  <div
                    className="relative mx-auto"
                    style={{ width: gridSpan, height: gridSpan }}
                  >
                    {isPair ? (
                      <svg
                        viewBox={`0 0 ${gridSpan} ${gridSpan}`}
                        className="pointer-events-none absolute inset-0 z-0 w-full h-full"
                        aria-hidden="true"
                      >
                        {step.rule === 'rect' ? (
                          <rect
                            x={center(minC)}
                            y={center(minR)}
                            width={center(maxC) - center(minC)}
                            height={center(maxR) - center(minR)}
                            fill="var(--color-primary-tint)"
                            fillOpacity="0.28"
                            stroke="var(--color-primary)"
                            strokeWidth="2"
                            strokeDasharray="4 4"
                            opacity="0.7"
                          />
                        ) : null}
                        {step.rule === 'row' ? (
                          <line
                            x1={0}
                            y1={center(step.posA.r)}
                            x2={gridSpan}
                            y2={center(step.posA.r)}
                            stroke="var(--color-primary)"
                            strokeWidth="2"
                            strokeDasharray="4 4"
                            opacity="0.55"
                          />
                        ) : null}
                        {step.rule === 'col' ? (
                          <line
                            x1={center(step.posA.c)}
                            y1={0}
                            x2={center(step.posA.c)}
                            y2={gridSpan}
                            stroke="var(--color-primary)"
                            strokeWidth="2"
                            strokeDasharray="4 4"
                            opacity="0.55"
                          />
                        ) : null}
                      </svg>
                    ) : null}

                    <div
                      className="relative z-10 grid gap-[6px]"
                      style={{ gridTemplateColumns: `repeat(5, ${cellSize}px)` }}
                    >
                      {step.grid.flatMap((row, r) =>
                        row.map((ch, c) => {
                          const isIn =
                            isPair &&
                            ((step.posA.r === r && step.posA.c === c) ||
                              (step.posB.r === r && step.posB.c === c));
                          const isOut =
                            isPair &&
                            ((step.outPosA.r === r && step.outPosA.c === c) ||
                              (step.outPosB.r === r && step.outPosB.c === c));
                          const isKeyHighlight = step.type === 'grid' && keyLetterSet.has(ch);

                          return (
                            <div
                              key={`${r}-${c}`}
                              style={{
                                width: cellSize,
                                height: cellSize,
                                transition: reducedMotion ? 'none' : 'all 220ms ease-out',
                              }}
                              className={cn(
                                'relative z-10 flex items-center justify-center rounded-[var(--radius-control)] border font-mono text-base font-semibold select-none',
                                isIn
                                  ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)] border-[var(--color-primary)]'
                                  : isOut
                                  ? 'bg-[var(--color-accent)] text-[var(--color-on-primary)] border-[var(--color-accent)]'
                                  : isKeyHighlight
                                  ? 'bg-[var(--color-primary-tint)] text-[var(--color-primary)] border-[var(--color-primary)]/45'
                                  : 'bg-[var(--color-surface)] text-[var(--color-text)] border-[var(--color-border)]'
                              )}
                            >
                              {ch === 'I' ? (
                                <span className="text-sm">I/J</span>
                              ) : (
                                ch
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>

                    {isPair ? (
                      <svg
                        viewBox={`0 0 ${gridSpan} ${gridSpan}`}
                        className="pointer-events-none absolute inset-0 z-20 w-full h-full"
                        aria-hidden="true"
                      >
                        <defs>
                          <marker
                            id="pf-arrow"
                            viewBox="0 0 10 10"
                            refX="8"
                            refY="5"
                            markerWidth="5"
                            markerHeight="5"
                            orient="auto"
                          >
                            <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--color-accent)" />
                          </marker>
                        </defs>
                        {[
                          [step.posA, step.outPosA],
                          [step.posB, step.outPosB],
                        ].map(([from, to], idx) => {
                          const x1 = center(from.c);
                          const y1 = center(from.r);
                          const x2 = center(to.c);
                          const y2 = center(to.r);
                          const dx = x2 - x1;
                          const dy = y2 - y1;
                          const dist = Math.hypot(dx, dy);
                          if (dist < 1) return null;
                          const pad = cellSize / 2 + 2;
                          const sx = x1 + (dx / dist) * pad;
                          const sy = y1 + (dy / dist) * pad;
                          const ex = x2 - (dx / dist) * pad;
                          const ey = y2 - (dy / dist) * pad;
                          return (
                            <line
                              key={idx}
                              x1={sx}
                              y1={sy}
                              x2={ex}
                              y2={ey}
                              stroke="var(--color-accent)"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                              markerEnd="url(#pf-arrow)"
                            />
                          );
                        })}
                      </svg>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap gap-3 text-xs text-[var(--color-text-muted)] pt-1">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-[var(--color-primary)]" />
                      {t('visualizer.legendActive')}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-[var(--color-accent)]" />
                      {t('visualizer.legendResult')}
                    </span>
                  </div>
                </div>

                <div className="w-full lg:max-w-xs space-y-4">
                  <div className="space-y-2">
                    <span className="text-xs font-medium text-[var(--color-text-muted)]">
                      {t('visualizer.playfairPairsTitle')}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {(step.pairs || []).map((pair, idx) => {
                        const isActive = step.type === 'pair' && idx === step.pairIndex;
                        const isDone = step.type === 'pair' && idx < step.pairIndex;
                        const outSlice = step.outputSoFar.slice(idx * 2, idx * 2 + 2);
                        return (
                          <div
                            key={`${pair}-${idx}`}
                            className={cn(
                              'flex flex-col items-center px-2.5 py-1.5 rounded-[var(--radius-control)] border font-mono text-xs min-w-[44px]',
                              isActive
                                ? 'border-[var(--color-primary)] bg-[var(--color-primary-tint)] text-[var(--color-text)] font-bold'
                                : isDone
                                ? 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)]'
                                : 'border-[var(--color-border)]/50 text-[var(--color-text-muted)]'
                            )}
                          >
                            <span>{pair}</span>
                            <span className="text-[11px] text-[var(--color-accent)]">
                              {outSlice || '··'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {step.type === 'pair' ? (
                    <div className="rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3 font-mono text-sm text-center">
                      <span className="text-[var(--color-primary)] font-bold">
                        {step.inA}
                        {step.inB}
                      </span>
                      <span className="mx-2 text-[var(--color-text-muted)]">→</span>
                      <span className="text-[var(--color-accent)] font-bold">
                        {step.outA}
                        {step.outB}
                      </span>
                    </div>
                  ) : null}

                  <div className="space-y-1">
                    <span className="text-xs font-medium text-[var(--color-text-muted)]">
                      {t('visualizer.outputSoFar')}
                    </span>
                    <div className="min-h-[38px] rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-inset)] px-3 py-2 font-mono text-sm text-[var(--color-text)] break-all">
                      {step.outputSoFar || '—'}
                    </div>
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
