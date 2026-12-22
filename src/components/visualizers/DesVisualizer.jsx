import { useMemo, useState } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { desBlockSteps, parseDesBlock, parseDesKey } from '../../crypto/des.js';
import { Input } from '../ui/Input.jsx';
import { Button } from '../ui/Button.jsx';
import { StatusBadge } from '../ui/StatusBadge.jsx';
import { ErrorMessage } from '../ui/ErrorMessage.jsx';
import { StepPlayer } from './StepPlayer.jsx';
import { cn } from '../../utils/cn.js';

const DEFAULT_ENCRYPT = '0123456789ABCDEF';
const DEFAULT_DECRYPT = '85E813540F0AB405';
const DEFAULT_KEY = '133457799BBCDFF1';

function groupBinary(binStr) {
  if (!binStr) return '';
  return binStr.match(/.{1,8}/g)?.join(' ') || binStr;
}

export function DesVisualizer() {
  const { t } = useTranslation();
  const [blockInput, setBlockInput] = useState(DEFAULT_ENCRYPT);
  const [key, setKey] = useState(DEFAULT_KEY);
  const [decrypt, setDecrypt] = useState(false);

  const keyValid = useMemo(() => Boolean(parseDesKey(key)), [key]);
  const parsedBlock = useMemo(
    () => (blockInput.length ? parseDesBlock(blockInput) : null),
    [blockInput]
  );
  const isTruncated = Boolean(parsedBlock?.truncated);

  const steps = useMemo(() => {
    if (!keyValid || !blockInput.length) return [];
    return desBlockSteps(blockInput, { key }, decrypt);
  }, [blockInput, key, decrypt, keyValid]);

  const handleExample = () => {
    setKey(DEFAULT_KEY);
    setBlockInput(decrypt ? DEFAULT_DECRYPT : DEFAULT_ENCRYPT);
  };

  const handleDirectionChange = (nextDecrypt) => {
    setDecrypt(nextDecrypt);
    if (nextDecrypt && blockInput === DEFAULT_ENCRYPT) setBlockInput(DEFAULT_DECRYPT);
    else if (!nextDecrypt && blockInput === DEFAULT_DECRYPT) setBlockInput(DEFAULT_ENCRYPT);
  };

  const getExplanation = (step) => {
    if (!step) return '';
    if (step.type === 'input') {
      return t('visualizer.desExplainInput', { hex: step.inputHex, key: step.keyHex });
    }
    if (step.type === 'ip') {
      return t('visualizer.desExplainIp', { ipHex: step.ipHex });
    }
    if (step.type === 'split') {
      return t('visualizer.desExplainSplit', { left: step.leftHex, right: step.rightHex });
    }
    if (step.type === 'round') {
      return t('visualizer.desExplainRound', {
        round: step.round,
        prevRound: step.round - 1,
        subkeyNum: step.subkeyNumber,
      });
    }
    if (step.type === 'swap') {
      return t('visualizer.desExplainSwap', { pre: step.preOutputHex });
    }
    return t('visualizer.desExplainFp', { out: step.outputHex });
  };

  const getMath = (step) => {
    if (!step) return '';
    if (step.type === 'input') return `block = 0x${step.inputHex} | key = 0x${step.keyHex}`;
    if (step.type === 'ip') return `IP(0x${step.inputHex}) = 0x${step.ipHex}`;
    if (step.type === 'split') return `L0 = 0x${step.leftHex}, R0 = 0x${step.rightHex}`;
    if (step.type === 'round') {
      return `E(R${step.round - 1})=0x${step.expandedHex} ^ K${step.subkeyNumber}=0x${step.subkeyHex} = 0x${step.xorHex} -> S-boxes=0x${step.sOutHex} -> P=0x${step.pOutHex} -> L${step.round}=0x${step.leftHex}, R${step.round}=0x${step.rightHex}`;
    }
    if (step.type === 'swap') return `preOutput = R16 || L16 = 0x${step.preOutputHex}`;
    return `FP(0x${step.preOutputHex}) = 0x${step.outputHex}`;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-sm text-[var(--color-text)]">
        <StatusBadge status="legacy" />
        <span className="min-w-0 flex-1">{t('visualizer.desLegacyNote')}</span>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-end gap-4">
        <Input
          id="viz-des-input"
          label={t('visualizer.desInputLabel')}
          value={blockInput}
          onChange={(e) => setBlockInput(e.target.value)}
          mono
          dir="ltr"
          className="flex-1"
        />
        <Input
          id="viz-des-key"
          label={t('visualizer.desKeyLabel')}
          value={key}
          onChange={(e) => setKey(e.target.value)}
          mono
          dir="ltr"
          className="flex-1"
        />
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

      {isTruncated ? (
        <p className="text-xs text-[var(--color-text-muted)]">
          {t('visualizer.showingFirstBytes', { max: 8 })}
        </p>
      ) : null}

      {!keyValid ? <ErrorMessage message={t('errors.des.key')} /> : null}

      {!blockInput.length && keyValid ? (
        <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface-raised)] p-8 text-center text-sm text-[var(--color-text-muted)]">
          {t('visualizer.emptyPrompt')}
        </div>
      ) : null}

      {steps.length > 0 ? (
        <StepPlayer
          steps={steps}
          resetKey={`${blockInput}|${key}|${decrypt}`}
          getExplanation={getExplanation}
          getMath={getMath}
          getSrSummary={(_s, idx, total) =>
            t('visualizer.desSrSummary', { current: idx + 1, total })
          }
          renderStage={(step) => (
            <div className="space-y-5 ltr-island">
              {/* Top halves / hex banner */}
              {(step.type === 'input' || step.type === 'ip' || step.type === 'fp') ? (
                <div className="space-y-3">
                  <div className="rounded-[var(--radius-control)] border border-[var(--color-primary)]/40 bg-[var(--color-primary-tint)] p-4 text-center space-y-1">
                    <span className="block text-xs font-medium text-[var(--color-text-muted)]">
                      {step.type === 'input' ? '64-bit Input Block (hex)' : step.type === 'ip' ? 'After Initial Permutation IP (hex)' : 'Final Output Block FP (hex)'}
                    </span>
                    <div className="font-mono text-xl sm:text-2xl font-bold tracking-wider text-[var(--color-primary)]">
                      {step.type === 'input' ? step.inputHex : step.type === 'ip' ? step.ipHex : step.outputHex}
                    </div>
                  </div>

                  <div className="space-y-1 overflow-x-auto">
                    <span className="block text-xs font-medium text-[var(--color-text-muted)]">
                      {t('visualizer.desBinaryLabel')}
                    </span>
                    <div className="min-w-max rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-inset)] px-3 py-2.5 font-mono text-xs text-[var(--color-text)]">
                      {groupBinary(
                        step.type === 'input' ? step.inputBin : step.type === 'ip' ? step.ipBin : step.outputBin
                      )}
                    </div>
                  </div>
                </div>
              ) : null}

              {step.type === 'split' || step.type === 'swap' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-[var(--radius-control)] border border-[var(--color-primary)]/40 bg-[var(--color-surface)] p-4 text-center space-y-1">
                    <span className="block text-xs text-[var(--color-text-muted)]">
                      {step.type === 'swap' ? 'R16 → Left' : `${t('visualizer.desLeftHalf')} L0`}
                    </span>
                    <div className="font-mono text-xl font-bold text-[var(--color-primary)]">
                      {step.leftHex}
                    </div>
                  </div>
                  <div className="rounded-[var(--radius-control)] border border-[var(--color-accent)]/40 bg-[var(--color-surface)] p-4 text-center space-y-1">
                    <span className="block text-xs text-[var(--color-text-muted)]">
                      {step.type === 'swap' ? 'L16 → Right' : `${t('visualizer.desRightHalf')} R0`}
                    </span>
                    <div className="font-mono text-xl font-bold text-[var(--color-accent)]">
                      {step.rightHex}
                    </div>
                  </div>
                </div>
              ) : null}

              {step.type === 'round' ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-sm font-semibold text-[var(--color-primary)]">
                      {t('visualizer.roundCounter', { round: step.round, total: step.totalRounds })}
                    </span>
                    <span className="font-mono text-xs px-2.5 py-1 rounded-[var(--radius-control)] border border-[var(--color-accent)]/40 bg-[var(--color-surface)] text-[var(--color-accent)]">
                      K{step.subkeyNumber} = {step.subkeyHex}
                    </span>
                  </div>

                  {/* Feistel flow pipeline */}
                  <div className="overflow-x-auto pb-1">
                    <div className="grid grid-cols-5 min-w-[680px] gap-2 items-stretch">
                      <div className="rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] p-2.5 space-y-1">
                        <span className="block text-[11px] text-[var(--color-text-muted)]">
                          {t('visualizer.desFlowExpand')}
                        </span>
                        <div className="font-mono text-xs font-semibold text-[var(--color-text)] break-all">
                          {step.expandedHex}
                        </div>
                      </div>
                      <div className="rounded-[var(--radius-control)] border border-[var(--color-accent)]/40 bg-[var(--color-surface)] p-2.5 space-y-1">
                        <span className="block text-[11px] text-[var(--color-text-muted)]">
                          {t('visualizer.desFlowXorKey', { num: step.subkeyNumber })}
                        </span>
                        <div className="font-mono text-xs font-semibold text-[var(--color-accent)] break-all">
                          {step.xorHex}
                        </div>
                      </div>
                      <div className="rounded-[var(--radius-control)] border border-[var(--color-primary)]/40 bg-[var(--color-surface)] p-2.5 space-y-1">
                        <span className="block text-[11px] text-[var(--color-text-muted)]">
                          {t('visualizer.desFlowSbox')}
                        </span>
                        <div className="font-mono text-xs font-semibold text-[var(--color-primary)] break-all">
                          {step.sOutHex}
                        </div>
                      </div>
                      <div className="rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] p-2.5 space-y-1">
                        <span className="block text-[11px] text-[var(--color-text-muted)]">
                          {t('visualizer.desFlowPermP')}
                        </span>
                        <div className="font-mono text-xs font-semibold text-[var(--color-text)] break-all">
                          {step.pOutHex}
                        </div>
                      </div>
                      <div className="rounded-[var(--radius-control)] border border-[var(--color-primary)] bg-[var(--color-primary-tint)] p-2.5 space-y-1">
                        <span className="block text-[11px] text-[var(--color-text-muted)]">
                          {t('visualizer.desFlowXorLeft')}
                        </span>
                        <div className="font-mono text-xs font-bold text-[var(--color-primary)] break-all">
                          {step.rightHex}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 8 S-Boxes mini grid */}
                  <div className="overflow-x-auto pb-1">
                    <div className="grid grid-cols-8 min-w-[560px] gap-1.5">
                      {step.sBoxDetails.map((sb) => (
                        <div
                          key={sb.box}
                          className="rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] p-2 text-center font-mono"
                        >
                          <div className="text-[10px] text-[var(--color-text-muted)]">S{sb.box}</div>
                          <div className="text-[10px] text-[var(--color-text)]">{sb.in6}</div>
                          <div className="text-xs font-bold text-[var(--color-primary)] mt-0.5">
                            0x{sb.out4}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Resulting L/R swap */}
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-3">
                    <div className="rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 flex items-center justify-between font-mono text-xs sm:text-sm">
                      <span className="text-[var(--color-text-muted)]">L{step.round} = R{step.round - 1}</span>
                      <strong className="text-[var(--color-text)]">{step.leftHex}</strong>
                    </div>
                    <ArrowRight className="hidden sm:block w-4 h-4 text-[var(--color-text-muted)]" aria-hidden="true" />
                    <div className="rounded-[var(--radius-control)] border border-[var(--color-primary)]/45 bg-[var(--color-primary-tint)] px-3 py-2 flex items-center justify-between font-mono text-xs sm:text-sm">
                      <span className="text-[var(--color-text-muted)]">R{step.round}</span>
                      <strong className="text-[var(--color-primary)]">{step.rightHex}</strong>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          )}
        />
      ) : null}
    </div>
  );
}
