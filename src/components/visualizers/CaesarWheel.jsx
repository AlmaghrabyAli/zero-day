import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { caesarSteps } from '../../crypto/caesar.js';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';
import { Input } from '../ui/Input.jsx';
import { NumberStepper } from '../ui/NumberStepper.jsx';
import { StepPlayer } from './StepPlayer.jsx';
import { cn } from '../../utils/cn.js';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export function CaesarWheel() {
  const { t } = useTranslation();
  const { reducedMotion } = useReducedMotion();
  const [sample, setSample] = useState('HELLO WORLD');
  const [shift, setShift] = useState(3);

  const safeShift = Math.min(25, Math.max(1, Number(shift) || 3));
  const steps = useMemo(() => caesarSteps(sample || 'HELLO', { shift: safeShift }, false), [sample, safeShift]);

  const rotationDeg = -(safeShift * (360 / 26));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end gap-4">
        <Input
          id="viz-caesar-input"
          label={t('visualizer.caesarInputLabel')}
          value={sample}
          onChange={(e) => setSample(e.target.value.slice(0, 40))}
          mono
          dir="ltr"
          className="flex-1"
        />
        <NumberStepper
          id="viz-caesar-shift"
          label={t('visualizer.caesarShiftLabel')}
          value={safeShift}
          min={1}
          max={25}
          onChange={(v) => setShift(v)}
        />
      </div>

      <StepPlayer
        steps={steps}
        getExplanation={(step) => {
          if (!step) return '';
          if (!step.isLetter) {
            return t('visualizer.caesarExplainPassthrough', { char: step.char });
          }
          return (
            t('visualizer.caesarExplainLetter', {
              char: step.char,
              from: step.fromIndex,
              shift: safeShift,
              result: step.result,
              to: step.toIndex,
            }) + (step.wrapped ? t('visualizer.caesarExplainWrap') : '')
          );
        }}
        renderStage={(step, activeIdx, allSteps) => (
          <div className="flex flex-col lg:flex-row items-center justify-center gap-8 ltr-island">
            {/* Double-ring alphabet wheel SVG */}
            <div className="relative w-[280px] h-[280px] sm:w-[320px] sm:h-[320px] shrink-0">
              <svg viewBox="0 0 320 320" className="w-full h-full" role="img" aria-label="Caesar alphabet wheel">
                <circle
                  cx="160"
                  cy="160"
                  r="154"
                  fill="none"
                  stroke="var(--color-border)"
                  strokeWidth="1"
                  strokeDasharray="2 5"
                />
                <circle
                  cx="160"
                  cy="160"
                  r="148"
                  fill="var(--color-surface)"
                  stroke="var(--color-border)"
                  strokeWidth="1.5"
                />
                <circle
                  cx="160"
                  cy="160"
                  r="112"
                  fill="var(--color-surface-inset)"
                  stroke="var(--color-border)"
                  strokeWidth="1.25"
                />

                {/* Outer static plain ring */}
                {ALPHABET.map((letter, idx) => {
                  const angle = (idx * 360) / 26 - 90;
                  const rad = (angle * Math.PI) / 180;
                  const x = 160 + 130 * Math.cos(rad);
                  const y = 160 + 130 * Math.sin(rad);
                  const isActive = step?.isLetter && step.fromIndex === idx;
                  return (
                    <g key={`out-${letter}`}>
                      {isActive ? (
                        <circle cx={x} cy={y} r="12" fill="var(--color-primary)" />
                      ) : null}
                      <text
                        x={x}
                        y={y + 4}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight={isActive ? '700' : '500'}
                        fontFamily="var(--font-mono)"
                        fill={isActive ? 'var(--color-on-primary)' : 'var(--color-text)'}
                      >
                        {letter}
                      </text>
                    </g>
                  );
                })}

                {/* Inner rotating cipher ring */}
                <g
                  style={{
                    transform: `rotate(${rotationDeg}deg)`,
                    transformOrigin: '160px 160px',
                    transition: reducedMotion ? 'none' : 'transform 350ms ease-out',
                  }}
                >
                  <circle
                    cx="160"
                    cy="160"
                    r="76"
                    fill="var(--color-surface-raised)"
                    stroke="var(--color-border)"
                    strokeWidth="1.5"
                  />
                  {ALPHABET.map((letter, idx) => {
                    const angle = (idx * 360) / 26 - 90;
                    const rad = (angle * Math.PI) / 180;
                    const x = 160 + 94 * Math.cos(rad);
                    const y = 160 + 94 * Math.sin(rad);
                    const isResult = step?.isLetter && step.toIndex === idx;
                    return (
                      <g key={`in-${letter}`}>
                        {isResult ? (
                          <circle cx={x} cy={y} r="11" fill="var(--color-accent)" />
                        ) : null}
                        <text
                          x={x}
                          y={y}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize="10"
                          fontWeight={isResult ? '700' : '500'}
                          fontFamily="var(--font-mono)"
                          fill={isResult ? 'var(--color-on-primary)' : 'var(--color-text-muted)'}
                          transform={`rotate(${-rotationDeg} ${x} ${y})`}
                        >
                          {letter}
                        </text>
                      </g>
                    );
                  })}
                </g>

                {/* Center readout */}
                <text
                  x="160"
                  y="152"
                  textAnchor="middle"
                  fontSize="12"
                  fontFamily="var(--font-mono)"
                  fill="var(--color-text-muted)"
                >
                  SHIFT +{safeShift}
                </text>
                <text
                  x="160"
                  y="176"
                  textAnchor="middle"
                  fontSize="20"
                  fontWeight="700"
                  fontFamily="var(--font-mono)"
                  fill="var(--color-primary)"
                >
                  {step ? `${step.char} → ${step.result}` : '—'}
                </text>
              </svg>
            </div>

            {/* Live letter-by-letter ribbon */}
            <div className="w-full lg:max-w-sm space-y-4">
              <div className="flex flex-wrap gap-3 text-xs text-[var(--color-text-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[var(--color-primary)]" />
                  {t('visualizer.caesarOuter')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[var(--color-accent)]" />
                  {t('visualizer.caesarInner')}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {allSteps.map((s, i) => (
                  <div
                    key={i}
                    className={cn(
                      'flex flex-col items-center min-w-[30px] px-1.5 py-1.5 rounded-[var(--radius-control)] border font-mono text-xs',
                      i === activeIdx
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary-tint)] text-[var(--color-text)] font-bold'
                        : i < activeIdx
                        ? 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)]'
                        : 'border-[var(--color-border)]/50 bg-transparent text-[var(--color-text-muted)]'
                    )}
                  >
                    <span>{s.char === ' ' ? '␣' : s.char}</span>
                    <span className="text-[10px] text-[var(--color-primary)]">
                      {i <= activeIdx ? (s.result === ' ' ? '␣' : s.result) : '·'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      />
    </div>
  );
}
