import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { vigenereSteps } from '../../crypto/vigenere.js';
import { Input } from '../ui/Input.jsx';
import { StepPlayer } from './StepPlayer.jsx';
import { cn } from '../../utils/cn.js';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export function VigenereTable() {
  const { t } = useTranslation();
  const [sample, setSample] = useState('ATTACKATDAWN');
  const [key, setKey] = useState('LEMON');

  const safeKey = key.replace(/[^A-Za-z]/g, '').toUpperCase() || 'LEMON';
  const steps = useMemo(() => vigenereSteps(sample || 'ATTACK', { key: safeKey }, false), [sample, safeKey]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          id="viz-vig-input"
          label={t('visualizer.vigenereInputLabel')}
          value={sample}
          onChange={(e) => setSample(e.target.value.slice(0, 32))}
          mono
          dir="ltr"
        />
        <Input
          id="viz-vig-key"
          label={t('visualizer.vigenereKeyLabel')}
          value={key}
          onChange={(e) => setKey(e.target.value.replace(/[^A-Za-z]/g, '').slice(0, 16))}
          mono
          dir="ltr"
        />
      </div>

      <StepPlayer
        steps={steps}
        getExplanation={(step) => {
          if (!step) return '';
          if (!step.isLetter) return t('visualizer.vigenereExplainPassthrough', { char: step.char });
          return t('visualizer.vigenereExplainLetter', {
            char: step.char,
            key: step.keyChar,
            shift: step.shift,
            result: step.result,
          });
        }}
        renderStage={(step, activeIdx, allSteps) => {
          const activeRow = step?.isLetter ? step.shift : -1;
          const activeCol = step?.isLetter ? step.fromIndex : -1;
          // Show a compact window around active rows/cols or full scrollable 26x26
          return (
            <div className="space-y-4 ltr-island">
              <div className="flex flex-wrap gap-1.5">
                {allSteps.map((s, i) => (
                  <div
                    key={i}
                    className={cn(
                      'flex flex-col items-center min-w-[32px] px-1.5 py-1 rounded-[var(--radius-control)] border font-mono text-xs',
                      i === activeIdx
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary-tint)] font-bold'
                        : 'border-[var(--color-border)] bg-[var(--color-surface)]'
                    )}
                  >
                    <span className="text-[var(--color-text-muted)] text-[10px]">{s.keyChar || '·'}</span>
                    <span className="text-[var(--color-text)]">{s.char === ' ' ? '␣' : s.char}</span>
                    <span className="text-[var(--color-primary)]">
                      {i <= activeIdx ? (s.result === ' ' ? '␣' : s.result) : '·'}
                    </span>
                  </div>
                ))}
              </div>

              <div className="overflow-auto max-h-[340px] rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-bg)]">
                <table className="border-collapse font-mono text-[11px] leading-none w-max">
                  <thead className="sticky top-0 z-10 bg-[var(--color-surface)]">
                    <tr>
                      <th className="w-6 h-6 text-[var(--color-text-muted)] border-b border-e border-[var(--color-border)]">
                        +
                      </th>
                      {ALPHABET.map((colChar, cIdx) => (
                        <th
                          key={`h-${colChar}`}
                          className={cn(
                            'w-6 h-6 text-center border-b border-[var(--color-border)] font-semibold',
                            cIdx === activeCol
                              ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]'
                              : 'text-[var(--color-text-muted)]'
                          )}
                        >
                          {colChar}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {ALPHABET.map((rowChar, rIdx) => {
                      const isRow = rIdx === activeRow;
                      return (
                        <tr key={`r-${rowChar}`}>
                          <th
                            className={cn(
                              'sticky start-0 w-6 h-6 text-center border-e border-[var(--color-border)] font-semibold',
                              isRow
                                ? 'bg-[var(--color-accent)] text-[var(--color-on-primary)]'
                                : 'bg-[var(--color-surface)] text-[var(--color-text-muted)]'
                            )}
                          >
                            {rowChar}
                          </th>
                          {ALPHABET.map((_, cIdx) => {
                            const cellChar = ALPHABET[(rIdx + cIdx) % 26];
                            const isCol = cIdx === activeCol;
                            const isHit = isRow && isCol;
                            return (
                              <td
                                key={`c-${rIdx}-${cIdx}`}
                                className={cn(
                                  'w-6 h-6 text-center',
                                  isHit
                                    ? 'bg-[var(--color-status-secure)] text-[var(--color-on-primary)] font-bold'
                                    : isRow
                                    ? 'bg-[var(--color-accent)]/15 text-[var(--color-text)]'
                                    : isCol
                                    ? 'bg-[var(--color-primary-tint)] text-[var(--color-text)]'
                                    : 'text-[var(--color-text-muted)]/75'
                                )}
                              >
                                {cellChar}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          );
        }}
      />
    </div>
  );
}
