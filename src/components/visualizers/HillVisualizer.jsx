import { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { hillSteps } from '../../crypto/hill.js';
import { normalizeLetters } from '../../crypto/helpers/text.js';
import { modInverse } from '../../crypto/helpers/math.js';
import { Input } from '../ui/Input.jsx';
import { Button } from '../ui/Button.jsx';
import { ErrorMessage } from '../ui/ErrorMessage.jsx';
import { StepPlayer } from './StepPlayer.jsx';
import { cn } from '../../utils/cn.js';

const MAX_CHARS = 12;
const DEFAULT_2 = { text: 'HELP', decryptText: 'HIAT', matrix: [[3, 3], [2, 5]] };
const DEFAULT_3 = {
  text: 'ACT',
  decryptText: 'POH',
  matrix: [
    [6, 24, 1],
    [13, 16, 10],
    [20, 17, 15],
  ],
};

function detMod26(m) {
  if (m.length === 2) {
    return (((m[0][0] * m[1][1] - m[0][1] * m[1][0]) % 26) + 26) % 26;
  }
  const [a, b, c] = m[0];
  const [d, e, f] = m[1];
  const [g, h, i] = m[2];
  return (((a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g)) % 26) + 26) % 26;
}

function MatrixGrid({ matrix, highlightRow = -1, label, compact = false }) {
  return (
    <div className="space-y-1.5">
      {label ? (
        <span className="block text-xs font-medium text-[var(--color-text-muted)] text-center">
          {label}
        </span>
      ) : null}
      <div className="inline-flex flex-col gap-1.5 px-2.5 py-2 border-x-2 border-[var(--color-border)] rounded-sm bg-[var(--color-surface)]">
        {matrix.map((row, r) => (
          <div
            key={r}
            className={cn(
              'flex items-center gap-1.5 px-1 rounded-[var(--radius-control)]',
              highlightRow === r ? 'bg-[var(--color-primary-tint)]' : ''
            )}
          >
            {row.map((val, c) => (
              <span
                key={c}
                className={cn(
                  'inline-flex items-center justify-center font-mono font-semibold text-[var(--color-text)]',
                  compact ? 'w-7 h-7 text-xs' : 'w-9 h-9 text-sm'
                )}
              >
                {val}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function HillVisualizer() {
  const { t } = useTranslation();
  const [size, setSize] = useState(2);
  const [text, setText] = useState(DEFAULT_2.text);
  const [matrix, setMatrix] = useState(DEFAULT_2.matrix);
  const [decrypt, setDecrypt] = useState(false);

  const isTruncated = text.length > MAX_CHARS;
  const effectiveText = isTruncated ? text.slice(0, MAX_CHARS) : text;
  const hasLetters = normalizeLetters(effectiveText, false).length > 0;

  const matrixValid = useMemo(() => {
    if (!Array.isArray(matrix) || matrix.length !== size) return false;
    if (matrix.some((row) => row.length !== size || row.some((v) => !Number.isInteger(Number(v)) || String(v).trim() === ''))) {
      return false;
    }
    const numeric = matrix.map((row) => row.map(Number));
    const det = detMod26(numeric);
    return modInverse(BigInt(det), 26n) !== null;
  }, [matrix, size]);

  const numericMatrix = useMemo(
    () => (matrixValid ? matrix.map((row) => row.map(Number)) : null),
    [matrixValid, matrix]
  );

  const steps = useMemo(() => {
    if (!matrixValid || !hasLetters || !numericMatrix) return [];
    return hillSteps(effectiveText, { size: String(size), matrix: numericMatrix }, decrypt);
  }, [effectiveText, size, numericMatrix, decrypt, matrixValid, hasLetters]);

  const handleSizeSwitch = (nextSize) => {
    setSize(nextSize);
    const preset = nextSize === 3 ? DEFAULT_3 : DEFAULT_2;
    setMatrix(preset.matrix);
    setText(decrypt ? preset.decryptText : preset.text);
  };

  const handleCellChange = (r, c, value) => {
    setMatrix((prev) =>
      prev.map((row, ri) => (ri === r ? row.map((v, ci) => (ci === c ? value : v)) : row))
    );
  };

  const handleExample = () => {
    const preset = size === 3 ? DEFAULT_3 : DEFAULT_2;
    setMatrix(preset.matrix);
    setText(decrypt ? preset.decryptText : preset.text);
  };

  const handleDirectionChange = (nextDecrypt) => {
    setDecrypt(nextDecrypt);
    const preset = size === 3 ? DEFAULT_3 : DEFAULT_2;
    if (nextDecrypt && text === preset.text) setText(preset.decryptText);
    else if (!nextDecrypt && text === preset.decryptText) setText(preset.text);
  };

  const getExplanation = (step) => {
    if (!step) return '';
    if (step.type === 'pad') {
      return t('visualizer.hillExplainPad', {
        size: step.size,
        raw: step.rawLetters,
        count: step.paddedCount,
        padded: step.normalized,
      });
    }
    if (step.type === 'inverse') {
      return t('visualizer.hillExplainInverse', {
        det: step.det,
        detInv: step.detInv,
      });
    }
    return t('visualizer.hillExplainBlock', {
      block: step.blockChars.join(''),
      vec: step.vec.join(', '),
      mods: step.rows.map((r) => r.modVal).join(', '),
      out: step.outChars.join(''),
    });
  };

  const getMath = (step) => {
    if (!step) return '';
    if (step.type === 'pad') return `"${step.rawLetters}" + "${'X'.repeat(step.paddedCount)}" = "${step.normalized}"`;
    if (step.type === 'inverse') return `det(K) mod 26 = ${step.det}, det^-1 mod 26 = ${step.detInv}`;
    return step.rows
      .map((r) => `row ${r.rowIndex + 1}: ${r.expression} = ${r.sum} ≡ ${r.modVal} (mod 26) -> ${r.outChar}`)
      .join(' | ');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-end gap-4">
        <Input
          id="viz-hill-input"
          label={t('visualizer.hillInputLabel')}
          value={text}
          onChange={(e) => setText(e.target.value)}
          mono
          dir="ltr"
          className="flex-1"
        />

        <div className="space-y-1.5 shrink-0">
          <span className="block text-xs font-medium text-[var(--color-text-muted)]">
            {t('visualizer.hillSizeLabel')}
          </span>
          <div className="inline-flex rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] p-0.5">
            {[2, 3].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => handleSizeSwitch(n)}
                aria-pressed={size === n}
                className={cn(
                  'px-3 h-9 rounded-[calc(var(--radius-control)-2px)] text-xs font-mono font-medium cursor-pointer transition-colors duration-150',
                  size === n
                    ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                )}
              >
                {n}×{n}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5 shrink-0">
          <span className="block text-xs font-medium text-[var(--color-text-muted)]">
            {t('visualizer.direction')}
          </span>
          <div className="inline-flex rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] p-0.5">
            <button
              type="button"
              onClick={() => handleDirectionChange(false)}
              aria-pressed={!decrypt}
              className={cn(
                'px-3 h-9 rounded-[calc(var(--radius-control)-2px)] text-xs font-medium cursor-pointer transition-colors duration-150 whitespace-nowrap',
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
                'px-3 h-9 rounded-[calc(var(--radius-control)-2px)] text-xs font-medium cursor-pointer transition-colors duration-150 whitespace-nowrap',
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

      {/* Editable key matrix */}
      <div className="space-y-2">
        <span className="block text-xs font-medium text-[var(--color-text-muted)]">
          {t('visualizer.hillMatrixLabel')}
        </span>
        <div
          className="inline-grid gap-2 p-2.5 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] ltr-island"
          style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 56px))` }}
        >
          {matrix.map((row, r) =>
            row.map((cell, c) => (
              <input
                key={`${r}-${c}`}
                type="number"
                value={cell}
                onChange={(e) => handleCellChange(r, c, e.target.value)}
                aria-label={`Matrix row ${r + 1} column ${c + 1}`}
                className="w-14 h-9 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-raised)] text-center font-mono text-sm text-[var(--color-text)] focus-visible:outline-2 focus-visible:outline-[var(--color-primary)]"
              />
            ))
          )}
        </div>
      </div>

      {isTruncated ? (
        <p className="text-xs text-[var(--color-text-muted)]">
          {t('visualizer.showingFirst', { max: MAX_CHARS })}
        </p>
      ) : null}

      {!matrixValid ? <ErrorMessage message={t('errors.hill.matrix')} /> : null}

      {!hasLetters && matrixValid ? (
        <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface-raised)] p-8 text-center text-sm text-[var(--color-text-muted)]">
          {t('visualizer.emptyPrompt')}
        </div>
      ) : null}

      {steps.length > 0 ? (
        <StepPlayer
          steps={steps}
          resetKey={`${effectiveText}|${size}|${JSON.stringify(numericMatrix)}|${decrypt}`}
          getExplanation={getExplanation}
          getMath={getMath}
          getSrSummary={(_s, idx, total) =>
            t('visualizer.hillSrSummary', { current: idx + 1, total })
          }
          renderStage={(step) => (
            <div className="space-y-5">
              {step.type === 'inverse' ? (
                <div className="flex flex-wrap items-center justify-center gap-6 overflow-x-auto pb-2 ltr-island">
                  <MatrixGrid matrix={step.matrix} label={t('visualizer.hillMatrixLabel')} />
                  <div className="text-center font-mono text-xs space-y-1 text-[var(--color-text-muted)]">
                    <div>det = {step.det}</div>
                    <div>det⁻¹ mod 26 = {step.detInv}</div>
                    <div className="text-lg text-[var(--color-primary)]">→</div>
                  </div>
                  <MatrixGrid matrix={step.inverseMatrix} label={t('visualizer.hillInverseLabel')} />
                </div>
              ) : null}

              {step.type === 'pad' ? (
                <div className="flex flex-wrap items-center justify-center gap-3 font-mono text-base ltr-island">
                  <span className="px-3 py-2 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)]">
                    {step.rawLetters}
                  </span>
                  <span className="text-[var(--color-primary)] font-bold">→</span>
                  <span className="px-3 py-2 rounded-[var(--radius-control)] border border-[var(--color-primary)] bg-[var(--color-primary-tint)] text-[var(--color-primary)] font-bold">
                    {step.normalized}
                  </span>
                </div>
              ) : null}

              {step.type === 'block' ? (
                <div className="space-y-5 ltr-island">
                  <div className="flex flex-wrap items-center justify-center gap-4 overflow-x-auto pb-2">
                    <MatrixGrid
                      matrix={step.activeMatrix}
                      label={step.decrypt ? t('visualizer.hillInverseLabel') : t('visualizer.hillMatrixLabel')}
                      compact={step.size === 3}
                    />
                    <span className="font-mono text-lg text-[var(--color-text-muted)]">×</span>
                    <div className="space-y-1.5">
                      <span className="block text-xs font-medium text-[var(--color-text-muted)] text-center">
                        {t('visualizer.hillVectorLabel')}
                      </span>
                      <div className="inline-flex flex-col gap-1.5 px-2.5 py-2 border-x-2 border-[var(--color-border)] rounded-sm bg-[var(--color-surface)]">
                        {step.blockChars.map((ch, idx) => (
                          <div key={idx} className="flex items-center justify-center gap-1.5 h-8 font-mono text-xs sm:text-sm">
                            <span className="text-[var(--color-primary)] font-bold">{ch}</span>
                            <span className="text-[var(--color-text-muted)]">({step.vec[idx]})</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <span className="font-mono text-lg text-[var(--color-text-muted)]">=</span>
                    <div className="space-y-1.5">
                      <span className="block text-xs font-medium text-[var(--color-text-muted)] text-center">
                        {t('visualizer.hillResultLabel')}
                      </span>
                      <div className="inline-flex flex-col gap-1.5 px-2.5 py-2 border-x-2 border-[var(--color-accent)] rounded-sm bg-[var(--color-surface)]">
                        {step.rows.map((r) => (
                          <div key={r.rowIndex} className="flex items-center justify-center gap-1.5 h-8 font-mono text-xs sm:text-sm">
                            <span className="text-[var(--color-accent)] font-bold">{r.outChar}</span>
                            <span className="text-[var(--color-text-muted)]">({r.modVal})</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Row-by-row multiplication breakdown */}
                  <div className="space-y-2 overflow-x-auto">
                    {step.rows.map((r) => (
                      <div
                        key={r.rowIndex}
                        className="min-w-max rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 font-mono text-xs sm:text-sm flex items-center justify-between gap-4"
                      >
                        <span className="text-[var(--color-text-muted)]">Row {r.rowIndex + 1}:</span>
                        <span className="text-[var(--color-text)]">
                          {r.expression} = <strong>{r.sum}</strong> ≡{' '}
                          <strong className="text-[var(--color-primary)]">{r.modVal}</strong> (mod 26)
                        </span>
                        <span className="px-2 py-0.5 rounded-[var(--radius-control)] bg-[var(--color-primary-tint)] text-[var(--color-accent)] font-bold">
                          {r.outChar}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="space-y-1">
                <span className="text-xs font-medium text-[var(--color-text-muted)]">
                  {t('visualizer.outputSoFar')}
                </span>
                <div className="min-h-[38px] rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-inset)] px-3 py-2 font-mono text-sm text-[var(--color-text)] break-all ltr-island">
                  {step.outputSoFar || '—'}
                </div>
              </div>
            </div>
          )}
        />
      ) : null}
    </div>
  );
}
