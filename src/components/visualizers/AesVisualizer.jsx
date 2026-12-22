import { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { aes128BlockSteps } from '../../crypto/aes.js';
import { utf8Encode } from '../../crypto/helpers/bytes.js';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';
import { Input } from '../ui/Input.jsx';
import { Button } from '../ui/Button.jsx';
import { ErrorMessage } from '../ui/ErrorMessage.jsx';
import { StepPlayer } from './StepPlayer.jsx';
import { cn } from '../../utils/cn.js';

const DEFAULT_BLOCK = '00112233445566778899aabbccddeeff';
const DEFAULT_KEY = '000102030405060708090a0b0c0d0e0f';

function HexMatrix({ matrix, changedCells = [], title, accent = false }) {
  const changedSet = new Set(changedCells);
  return (
    <div className="space-y-2">
      <span className="block text-xs font-medium text-[var(--color-text-muted)] text-center">
        {title}
      </span>
      <div className="grid grid-cols-4 gap-1.5 p-2.5 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] min-w-[196px]">
        {matrix.flatMap((row, r) =>
          row.map((byteHex, c) => {
            const changed = changedSet.has(`${r}-${c}`);
            return (
              <div
                key={`${r}-${c}`}
                className={cn(
                  'h-10 w-10 flex items-center justify-center rounded-[var(--radius-control)] border font-mono text-xs sm:text-sm font-semibold uppercase',
                  accent
                    ? 'border-[var(--color-accent)]/40 bg-[var(--color-surface-raised)] text-[var(--color-accent)]'
                    : changed
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary-tint)] text-[var(--color-primary)] font-bold'
                    : 'border-[var(--color-border-subtle)] bg-[var(--color-surface-raised)] text-[var(--color-text)]'
                )}
              >
                {byteHex}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export function AesVisualizer() {
  const { t } = useTranslation();
  const { reducedMotion } = useReducedMotion();
  const [blockInput, setBlockInput] = useState(DEFAULT_BLOCK);
  const [keyInput, setKeyInput] = useState(DEFAULT_KEY);

  const keyValid = useMemo(() => {
    const clean = keyInput.replace(/\s+/g, '');
    if (/^[0-9a-fA-F]{32}$/.test(clean)) return true;
    return utf8Encode(keyInput).length === 16;
  }, [keyInput]);

  const isTruncated = useMemo(() => {
    const clean = blockInput.replace(/\s+/g, '');
    if (/^[0-9a-fA-F]{32}$/.test(clean)) return false;
    return utf8Encode(blockInput).length > 16;
  }, [blockInput]);

  const steps = useMemo(() => {
    if (!keyValid || !blockInput.length) return [];
    return aes128BlockSteps(blockInput, { keyHex: keyInput });
  }, [blockInput, keyInput, keyValid]);

  const handleExample = () => {
    setBlockInput(DEFAULT_BLOCK);
    setKeyInput(DEFAULT_KEY);
  };

  const getOpLabel = (step) => {
    if (!step) return '';
    if (step.op === 'input') return t('visualizer.aesOpInput');
    if (step.op === 'subBytes') return t('visualizer.aesOpSubBytes');
    if (step.op === 'shiftRows') return t('visualizer.aesOpShiftRows');
    if (step.op === 'mixColumns') return t('visualizer.aesOpMixColumns');
    return t('visualizer.aesOpAddRoundKey');
  };

  const getExplanation = (step) => {
    if (!step) return '';
    if (step.op === 'input') return t('visualizer.aesExplainInput');
    if (step.op === 'addRoundKey' && step.round === 0) return t('visualizer.aesExplainAddRoundKey0');
    if (step.op === 'subBytes') return t('visualizer.aesExplainSubBytes', { round: step.round });
    if (step.op === 'shiftRows') return t('visualizer.aesExplainShiftRows', { round: step.round });
    if (step.op === 'mixColumns') return t('visualizer.aesExplainMixColumns', { round: step.round });
    const base = t('visualizer.aesExplainAddRoundKey', { round: step.round });
    return step.round === 10 ? `${base} ${t('visualizer.aesNoMixLast')}` : base;
  };

  const getMath = (step) => {
    if (!step) return '';
    return `Round ${step.round}/10 · ${step.op} | state = ${step.stateHex} | roundKey = ${step.roundKeyHex}`;
  };

  return (
    <div className="space-y-5">
      <div className="rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-sm text-[var(--color-text)]">
        {t('visualizer.aesHonestyNote')}
      </div>

      <div className="flex flex-col lg:flex-row lg:items-end gap-4">
        <Input
          id="viz-aes-input"
          label={t('visualizer.aesInputLabel')}
          value={blockInput}
          onChange={(e) => setBlockInput(e.target.value)}
          mono
          dir="ltr"
          className="flex-1"
        />
        <Input
          id="viz-aes-key"
          label={t('visualizer.aesKeyLabel')}
          value={keyInput}
          onChange={(e) => setKeyInput(e.target.value)}
          mono
          dir="ltr"
          className="flex-1"
        />
        <Button variant="secondary" icon={RotateCcw} onClick={handleExample} className="shrink-0">
          {t('visualizer.tryExample')}
        </Button>
      </div>

      {isTruncated ? (
        <p className="text-xs text-[var(--color-text-muted)]">
          {t('visualizer.showingFirstBytes', { max: 16 })}
        </p>
      ) : null}

      {!keyValid ? <ErrorMessage message={t('visualizer.aesKeyLabel')} /> : null}

      {!blockInput.length && keyValid ? (
        <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface-raised)] p-8 text-center text-sm text-[var(--color-text-muted)]">
          {t('visualizer.emptyPrompt')}
        </div>
      ) : null}

      {steps.length > 0 ? (
        <StepPlayer
          steps={steps}
          resetKey={`${blockInput}|${keyInput}`}
          getExplanation={getExplanation}
          getMath={getMath}
          getSrSummary={(s) =>
            t('visualizer.aesSrSummary', { op: getOpLabel(s), round: s?.round ?? 0 })
          }
          renderStage={(step) => (
            <div className="space-y-5 ltr-island">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-semibold text-[var(--color-primary)]">
                    {t('visualizer.roundCounter', { round: step.round, total: step.totalRounds })}
                  </span>
                  <span className="text-[var(--color-border)]" aria-hidden="true">·</span>
                  <span className="text-sm font-semibold text-[var(--color-text)]">
                    {getOpLabel(step)}
                  </span>
                </div>
                <span className="text-xs text-[var(--color-text-muted)]">
                  {t('visualizer.aesChangedHint')}
                </span>
              </div>

              <div className="overflow-x-auto pb-1">
                <div
                  className="flex flex-col sm:flex-row items-center justify-center gap-6 min-w-max mx-auto"
                  style={{ transition: reducedMotion ? 'none' : 'opacity 180ms ease-out' }}
                >
                  <HexMatrix
                    matrix={step.stateMatrix}
                    changedCells={step.changedCells}
                    title={t('visualizer.aesStateTitle')}
                  />
                  {step.op === 'addRoundKey' || step.op === 'input' ? (
                    <HexMatrix
                      matrix={step.roundKeyMatrix}
                      title={`${t('visualizer.aesRoundKeyTitle')} #${step.round}`}
                      accent
                    />
                  ) : null}
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-xs font-medium text-[var(--color-text-muted)]">
                  State (hex)
                </span>
                <div className="min-h-[38px] rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-inset)] px-3 py-2 font-mono text-xs sm:text-sm text-[var(--color-text)] break-all uppercase">
                  {step.stateHex}
                </div>
              </div>
            </div>
          )}
        />
      ) : null}
    </div>
  );
}
