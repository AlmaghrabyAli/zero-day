import { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { computeColumnOrder, rowColumnSteps, validateKey } from '../../crypto/rowColumn.js';
import { toCodePoints } from '../../crypto/helpers/text.js';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';
import { Input } from '../ui/Input.jsx';
import { Button } from '../ui/Button.jsx';
import { ErrorMessage } from '../ui/ErrorMessage.jsx';
import { StepPlayer } from './StepPlayer.jsx';
import { cn } from '../../utils/cn.js';

const MAX_CHARS = 25;
const DEFAULT_ENCRYPT = 'ATTACKATDAWN';
const DEFAULT_DECRYPT = 'TKAATNACDTAW';
const DEFAULT_KEY = 'CADB';

function formatChar(ch) {
  if (ch === ' ') return '␣';
  return ch;
}

export function RowColumnVisualizer() {
  const { t } = useTranslation();
  const { reducedMotion } = useReducedMotion();
  const [text, setText] = useState(DEFAULT_ENCRYPT);
  const [key, setKey] = useState(DEFAULT_KEY);
  const [decrypt, setDecrypt] = useState(false);

  const codePoints = useMemo(() => toCodePoints(text), [text]);
  const isTruncated = codePoints.length > MAX_CHARS;
  const effectiveText = useMemo(
    () => (isTruncated ? codePoints.slice(0, MAX_CHARS).join('') : text),
    [codePoints, isTruncated, text]
  );

  const keyError = validateKey(key, { text: effectiveText });
  const keyOrderPreview = useMemo(() => {
    const clean = String(key ?? '').trim();
    if (!/^[A-Za-z]{2,20}$/.test(clean)) return null;
    return computeColumnOrder(clean);
  }, [key]);

  const steps = useMemo(() => {
    if (!effectiveText.length || keyError) return [];
    return rowColumnSteps(effectiveText, { key }, decrypt);
  }, [effectiveText, key, decrypt, keyError]);

  const handleExample = () => {
    setKey(DEFAULT_KEY);
    setText(decrypt ? DEFAULT_DECRYPT : DEFAULT_ENCRYPT);
  };

  const handleDirectionChange = (nextDecrypt) => {
    setDecrypt(nextDecrypt);
    if (nextDecrypt && text === DEFAULT_ENCRYPT && key.trim().toUpperCase() === DEFAULT_KEY) {
      setText(DEFAULT_DECRYPT);
    } else if (!nextDecrypt && text === DEFAULT_DECRYPT && key.trim().toUpperCase() === DEFAULT_KEY) {
      setText(DEFAULT_ENCRYPT);
    }
  };

  const getExplanation = (step) => {
    if (!step) return '';
    if (step.phase === 'fillRow') {
      return t('visualizer.rowColExplainFillRow', {
        row: step.activeRow + 1,
        chars: step.rowChars.map(formatChar).join(''),
      });
    }
    if (step.phase === 'readCol') {
      return t('visualizer.rowColExplainReadCol', {
        rank: step.activeRank,
        key: step.activeKeyLetter,
        chars: step.colChars.map(formatChar).join(''),
      });
    }
    if (step.phase === 'fillCol') {
      return t('visualizer.rowColExplainFillCol', {
        rank: step.activeRank,
        key: step.activeKeyLetter,
        len: step.colChars.length,
        chars: step.colChars.map(formatChar).join(''),
      });
    }
    return t('visualizer.rowColExplainReadRow', {
      row: step.activeRow + 1,
      chars: step.rowChars.map(formatChar).join(''),
    });
  };

  const getMath = (step) => {
    if (!step) return '';
    const lengths = step.colLengths.join(', ');
    return `length=${step.totalLen}, cols=${step.cols}, rows=${step.rows}, keyOrder=[${step.ranks.join(' ')}], colLengths=[${lengths}]`;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-end gap-4">
        <Input
          id="viz-rowcol-input"
          label={t('visualizer.rowColInputLabel')}
          value={text}
          onChange={(e) => setText(e.target.value)}
          mono
          dir="auto"
          className="flex-1"
        />
        <Input
          id="viz-rowcol-key"
          label={t('visualizer.rowColKeyLabel')}
          value={key}
          onChange={(e) => setKey(e.target.value)}
          mono
          dir="ltr"
          className="w-full lg:w-44"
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

      {keyOrderPreview ? (
        <p className="text-xs text-[var(--color-text-muted)]">
          {t('visualizer.rowColOrderNote', { order: keyOrderPreview.ranks.join(' ') })}
        </p>
      ) : null}

      {isTruncated ? (
        <p className="text-xs text-[var(--color-text-muted)]">
          {t('visualizer.showingFirst', { max: MAX_CHARS })}
        </p>
      ) : null}

      {keyError ? <ErrorMessage message={t(keyError)} /> : null}

      {!effectiveText.length ? (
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
          getSrSummary={(s, idx, total) =>
            t('visualizer.rowColSrSummary', {
              key: s?.letters?.join('') ?? key,
              current: idx + 1,
              total,
            })
          }
          renderStage={(step) => (
            <div className="space-y-4">
              <div className="overflow-x-auto pb-2 ltr-island">
                <table className="border-separate border-spacing-1.5 mx-auto font-mono text-xs sm:text-sm">
                  <thead>
                    <tr>
                      <th className="w-10" aria-hidden="true" />
                      {step.letters.map((letter, c) => {
                        const isColActive = step.activeCol === c;
                        return (
                          <th key={`k-${c}`} className="text-center font-normal">
                            <div
                              style={{ transition: reducedMotion ? 'none' : 'all 180ms ease-out' }}
                              className={cn(
                                'flex flex-col items-center justify-center min-w-10 px-2 py-1.5 rounded-[var(--radius-control)] border',
                                isColActive
                                  ? 'bg-[var(--color-accent)] text-[var(--color-on-primary)] border-[var(--color-accent)]'
                                  : 'bg-[var(--color-surface)] text-[var(--color-text)] border-[var(--color-border)]'
                              )}
                            >
                              <span className="font-bold leading-tight">{letter}</span>
                              <span
                                className={cn(
                                  'text-[10px] leading-tight mt-0.5',
                                  isColActive ? 'text-[var(--color-on-primary)]/90' : 'text-[var(--color-text-muted)]'
                                )}
                              >
                                {step.ranks[c]}
                              </span>
                            </div>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {step.grid.map((row, r) => {
                      const isRowActive = step.activeRow === r;
                      return (
                        <tr key={`r-${r}`}>
                          <th
                            className={cn(
                              'text-end pe-2 font-mono text-xs font-medium',
                              isRowActive ? 'text-[var(--color-primary)] font-bold' : 'text-[var(--color-text-muted)]'
                            )}
                          >
                            {t('visualizer.rowColRowLabel', { num: r + 1 })}
                          </th>
                          {row.map((cell, c) => {
                            const isColActive = step.activeCol === c;
                            const isEmpty = cell === null;
                            return (
                              <td key={`cell-${r}-${c}`}>
                                <div
                                  style={{ transition: reducedMotion ? 'none' : 'all 180ms ease-out' }}
                                  className={cn(
                                    'flex items-center justify-center min-w-10 h-10 rounded-[var(--radius-control)] border font-semibold',
                                    isEmpty
                                      ? 'bg-transparent border-dashed border-[var(--color-border-subtle)] text-[var(--color-text-muted)]/40'
                                      : isColActive
                                      ? 'bg-[var(--color-accent)] text-[var(--color-on-primary)] border-[var(--color-accent)]'
                                      : isRowActive
                                      ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)] border-[var(--color-primary)]'
                                      : 'bg-[var(--color-surface-raised)] text-[var(--color-text)] border-[var(--color-border)]'
                                  )}
                                >
                                  {isEmpty ? '·' : formatChar(cell)}
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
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
          )}
        />
      ) : null}
    </div>
  );
}
