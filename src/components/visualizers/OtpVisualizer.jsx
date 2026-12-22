import { useMemo, useState } from 'react';
import { KeyRound, RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { generateOtpKey, otpSteps } from '../../crypto/oneTimePad.js';
import { isOnlyAsciiLetters, normalizeLetters } from '../../crypto/helpers/text.js';
import { Input } from '../ui/Input.jsx';
import { Button } from '../ui/Button.jsx';
import { ErrorMessage } from '../ui/ErrorMessage.jsx';
import { StepPlayer } from './StepPlayer.jsx';
import { cn } from '../../utils/cn.js';

const MAX_CHARS = 16;
const DEFAULT_ENCRYPT = 'HELLO';
const DEFAULT_DECRYPT = 'EQNVZ';
const DEFAULT_KEY = 'XMCKL';

export function OtpVisualizer() {
  const { t } = useTranslation();
  const [text, setText] = useState(DEFAULT_ENCRYPT);
  const [key, setKey] = useState(DEFAULT_KEY);
  const [decrypt, setDecrypt] = useState(false);

  const isTruncated = text.length > MAX_CHARS;
  const effectiveText = isTruncated ? text.slice(0, MAX_CHARS) : text;
  const cleaned = normalizeLetters(effectiveText, false);
  const cleanKey = String(key ?? '').trim().toUpperCase();
  const keyValid =
    cleaned.length > 0 &&
    cleanKey.length === cleaned.length &&
    isOnlyAsciiLetters(cleanKey);

  const steps = useMemo(() => {
    if (!keyValid) return [];
    return otpSteps(effectiveText, { key: cleanKey }, decrypt);
  }, [effectiveText, cleanKey, decrypt, keyValid]);

  const handleGenerateKey = () => {
    if (!cleaned.length) return;
    setKey(generateOtpKey(cleaned.length));
  };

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
    return t(step.decrypt ? 'visualizer.otpExplainDecrypt' : 'visualizer.otpExplainEncrypt', {
      plain: step.plainChar,
      pNum: step.pNum,
      key: step.keyChar,
      kNum: step.kNum,
      sum: step.rawSum,
      mod: step.modNum,
      result: step.resultChar,
    });
  };

  const getMath = (step) => {
    if (!step) return '';
    const op = step.decrypt ? '-' : '+';
    return `(${step.plainChar}=${step.pNum} ${op} ${step.keyChar}=${step.kNum}) mod 26 = (${step.rawSum}) mod 26 = ${step.modNum} -> ${step.resultChar}`;
  };

  return (
    <div className="space-y-5">
      <div className="rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-sm text-[var(--color-text)]">
        {t('visualizer.otpNeverReuse')}
      </div>

      <div className="flex flex-col lg:flex-row lg:items-end gap-4">
        <Input
          id="viz-otp-input"
          label={t('visualizer.otpInputLabel')}
          value={text}
          onChange={(e) => setText(e.target.value)}
          mono
          dir="ltr"
          className="flex-1"
        />
        <Input
          id="viz-otp-key"
          label={t('visualizer.otpKeyLabel')}
          value={key}
          onChange={(e) => setKey(e.target.value.toUpperCase())}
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
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" icon={KeyRound} onClick={handleGenerateKey} disabled={!cleaned.length}>
          {t('visualizer.otpGenerateKey')}
        </Button>
        <Button variant="secondary" icon={RotateCcw} onClick={handleExample}>
          {t('visualizer.tryExample')}
        </Button>
      </div>

      {isTruncated ? (
        <p className="text-xs text-[var(--color-text-muted)]">
          {t('visualizer.showingFirst', { max: MAX_CHARS })}
        </p>
      ) : null}

      {cleaned.length > 0 && !keyValid ? <ErrorMessage message={t('errors.otp.key')} /> : null}

      {!cleaned.length ? (
        <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface-raised)] p-8 text-center text-sm text-[var(--color-text-muted)]">
          {t('visualizer.emptyPrompt')}
        </div>
      ) : null}

      {steps.length > 0 ? (
        <StepPlayer
          steps={steps}
          resetKey={`${effectiveText}|${cleanKey}|${decrypt}`}
          getExplanation={getExplanation}
          getMath={getMath}
          getSrSummary={(_s, idx, total) =>
            t('visualizer.otpSrSummary', { current: idx + 1, total })
          }
          renderStage={(step, activeIdx, allSteps) => (
            <div className="space-y-4">
              <div className="overflow-x-auto ltr-island">
                <table className="w-full min-w-[440px] border-collapse font-mono text-sm">
                  <thead>
                    <tr className="border-b border-[var(--color-border)] text-xs text-[var(--color-text-muted)]">
                      <th className="py-2 px-2 text-center font-medium">{t('visualizer.otpColPlain')}</th>
                      <th className="py-2 px-2 text-center font-medium">{t('visualizer.otpColPNum')}</th>
                      <th className="py-2 px-2 text-center font-medium">{t('visualizer.otpColKey')}</th>
                      <th className="py-2 px-2 text-center font-medium">{t('visualizer.otpColKNum')}</th>
                      <th className="py-2 px-2 text-center font-medium">{t('visualizer.otpColSum')}</th>
                      <th className="py-2 px-2 text-center font-medium">{t('visualizer.otpColMod')}</th>
                      <th className="py-2 px-2 text-center font-medium">{t('visualizer.otpColOut')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allSteps.map((row, idx) => {
                      const isActive = idx === activeIdx;
                      const isDone = idx < activeIdx;
                      return (
                        <tr
                          key={idx}
                          className={cn(
                            'border-b border-[var(--color-border-subtle)] last:border-b-0',
                            isActive
                              ? 'bg-[var(--color-primary-tint)] text-[var(--color-text)] font-bold'
                              : isDone
                              ? 'text-[var(--color-text)]'
                              : 'text-[var(--color-text-muted)]/60'
                          )}
                        >
                          <td className="py-2.5 px-2 text-center">{row.plainChar}</td>
                          <td className="py-2.5 px-2 text-center">{row.pNum}</td>
                          <td className={cn('py-2.5 px-2 text-center', isActive ? 'text-[var(--color-accent)]' : '')}>
                            {row.keyChar}
                          </td>
                          <td className="py-2.5 px-2 text-center">{row.kNum}</td>
                          <td className="py-2.5 px-2 text-center">
                            {idx <= activeIdx ? row.rawSum : '·'}
                          </td>
                          <td className="py-2.5 px-2 text-center">
                            {idx <= activeIdx ? row.modNum : '·'}
                          </td>
                          <td className={cn('py-2.5 px-2 text-center', idx <= activeIdx ? 'text-[var(--color-primary)] font-bold' : '')}>
                            {idx <= activeIdx ? row.resultChar : '·'}
                          </td>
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
