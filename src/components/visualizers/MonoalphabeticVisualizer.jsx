import { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  STANDARD_ALPHABET,
  monoalphabeticSteps,
  resolveSubstitutionAlphabet,
  validateCustomAlphabet,
  validateKeyword,
} from '../../crypto/monoalphabetic.js';
import { toCodePoints } from '../../crypto/helpers/text.js';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';
import { Input } from '../ui/Input.jsx';
import { Button } from '../ui/Button.jsx';
import { ErrorMessage } from '../ui/ErrorMessage.jsx';
import { StepPlayer } from './StepPlayer.jsx';
import { cn } from '../../utils/cn.js';

const MAX_CHARS = 16;
const DEFAULT_ENCRYPT = 'HELLO WORLD';
const DEFAULT_DECRYPT = 'DAIIL VLOIR';
const DEFAULT_KEYWORD = 'ZEBRAS';

function formatChar(ch) {
  if (ch === ' ') return '␣';
  return ch;
}

export function MonoalphabeticVisualizer() {
  const { t } = useTranslation();
  const { reducedMotion } = useReducedMotion();
  const [text, setText] = useState(DEFAULT_ENCRYPT);
  const [keyword, setKeyword] = useState(DEFAULT_KEYWORD);
  const [customAlphabet, setCustomAlphabet] = useState('');
  const [decrypt, setDecrypt] = useState(false);

  const codePoints = useMemo(() => toCodePoints(text), [text]);
  const isTruncated = codePoints.length > MAX_CHARS;
  const effectiveText = useMemo(
    () => (isTruncated ? codePoints.slice(0, MAX_CHARS).join('') : text),
    [codePoints, isTruncated, text]
  );

  const customError = validateCustomAlphabet(customAlphabet);
  const keywordError = validateKeyword(keyword, { customAlphabet });
  const validationError = customError || keywordError;
  const resolved = useMemo(
    () => resolveSubstitutionAlphabet({ keyword, customAlphabet }),
    [keyword, customAlphabet]
  );

  const steps = useMemo(() => {
    if (!effectiveText.length || !resolved.ok) return [];
    return monoalphabeticSteps(effectiveText, { keyword, customAlphabet }, decrypt);
  }, [effectiveText, keyword, customAlphabet, decrypt, resolved.ok]);

  const handleExample = () => {
    setKeyword(DEFAULT_KEYWORD);
    setCustomAlphabet('');
    setText(decrypt ? DEFAULT_DECRYPT : DEFAULT_ENCRYPT);
  };

  const handleDirectionChange = (nextDecrypt) => {
    setDecrypt(nextDecrypt);
    if (nextDecrypt && text === DEFAULT_ENCRYPT && keyword === DEFAULT_KEYWORD && !customAlphabet) {
      setText(DEFAULT_DECRYPT);
    } else if (!nextDecrypt && text === DEFAULT_DECRYPT && keyword === DEFAULT_KEYWORD && !customAlphabet) {
      setText(DEFAULT_ENCRYPT);
    }
  };

  const getExplanation = (step) => {
    if (!step) return '';
    if (!step.isLetter) {
      return t('visualizer.monoExplainPassthrough', {
        char: step.char === ' ' ? 'space' : step.char,
      });
    }
    return t(step.decrypt ? 'visualizer.monoExplainDecrypt' : 'visualizer.monoExplainEncrypt', {
      char: step.plainChar,
      result: step.resultUpper,
      pos: step.fromIndex,
    });
  };

  const getMath = (step) => {
    if (!step) return '';
    if (!step.isLetter) {
      return `'${formatChar(step.char)}' is non-ASCII A-Z -> kept unchanged`;
    }
    const dir = step.decrypt ? 'cipher -> plain' : 'plain -> cipher';
    return `${dir}: index=${step.fromIndex} | ${step.plainChar} -> ${step.resultUpper} (case preserved: '${step.char}' -> '${step.result}')`;
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-4">
          <Input
            id="viz-mono-input"
            label={t('visualizer.monoInputLabel')}
            value={text}
            onChange={(e) => setText(e.target.value)}
            mono
            dir="auto"
          />
        </div>
        <div className="md:col-span-3">
          <Input
            id="viz-mono-keyword"
            label={t('visualizer.monoKeywordLabel')}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            mono
            dir="ltr"
          />
        </div>
        <div className="md:col-span-3">
          <div className="space-y-1.5">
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
        </div>
        <div className="md:col-span-2 flex md:justify-end">
          <Button variant="secondary" icon={RotateCcw} onClick={handleExample} className="w-full md:w-auto">
            {t('visualizer.tryExample')}
          </Button>
        </div>
      </div>

      <div className="max-w-md">
        <Input
          id="viz-mono-custom"
          label={t('visualizer.monoCustomLabel')}
          value={customAlphabet}
          onChange={(e) => setCustomAlphabet(e.target.value)}
          placeholder="QWERTYUIOPASDFGHJKLZXCVBNM"
          mono
          dir="ltr"
        />
      </div>

      {isTruncated ? (
        <p className="text-xs text-[var(--color-text-muted)]">
          {t('visualizer.showingFirst', { max: MAX_CHARS })}
        </p>
      ) : null}

      {validationError ? <ErrorMessage message={t(validationError)} /> : null}

      {!effectiveText.length ? (
        <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface-raised)] p-8 text-center text-sm text-[var(--color-text-muted)]">
          {t('visualizer.emptyPrompt')}
        </div>
      ) : null}

      {steps.length > 0 ? (
        <StepPlayer
          steps={steps}
          resetKey={`${effectiveText}|${keyword}|${customAlphabet}|${decrypt}`}
          getExplanation={getExplanation}
          getMath={getMath}
          getSrSummary={(_, idx, total) =>
            t('visualizer.monoSrSummary', { current: idx + 1, total })
          }
          renderStage={(step) => {
            const topRow = STANDARD_ALPHABET.split('');
            const bottomRow = step.alphabet.split('');
            return (
              <div className="space-y-4">
                <div className="overflow-x-auto pb-2 ltr-island">
                  <table className="border-collapse w-max min-w-full text-center font-mono text-xs sm:text-sm">
                    <tbody>
                      <tr>
                        <th className="pe-2 py-2 text-start font-sans text-xs font-medium text-[var(--color-text-muted)] sticky start-0 bg-[var(--color-surface-raised)]">
                          {t('visualizer.monoPlainRow')}
                        </th>
                        {topRow.map((letter, idx) => {
                          const isActive = step.isLetter && step.fromIndex === idx;
                          return (
                            <td key={`p-${letter}`} className="px-0.5 py-1">
                              <span
                                style={{ transition: reducedMotion ? 'none' : 'all 180ms ease-out' }}
                                className={cn(
                                  'inline-flex items-center justify-center w-7 h-7 rounded-[6px] border font-semibold',
                                  isActive && !step.decrypt
                                    ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)] border-[var(--color-primary)]'
                                    : isActive && step.decrypt
                                    ? 'bg-[var(--color-accent)] text-[var(--color-on-primary)] border-[var(--color-accent)]'
                                    : 'bg-[var(--color-surface)] text-[var(--color-text)] border-[var(--color-border-subtle)]'
                                )}
                              >
                                {letter}
                              </span>
                            </td>
                          );
                        })}
                      </tr>
                      <tr>
                        <th className="pe-2 py-2 text-start font-sans text-xs font-medium text-[var(--color-text-muted)] sticky start-0 bg-[var(--color-surface-raised)]">
                          {t('visualizer.monoCipherRow')}
                        </th>
                        {bottomRow.map((letter, idx) => {
                          const isActive = step.isLetter && step.toIndex === idx;
                          return (
                            <td key={`c-${idx}`} className="px-0.5 py-1">
                              <span
                                style={{ transition: reducedMotion ? 'none' : 'all 180ms ease-out' }}
                                className={cn(
                                  'inline-flex items-center justify-center w-7 h-7 rounded-[6px] border font-semibold',
                                  isActive && !step.decrypt
                                    ? 'bg-[var(--color-accent)] text-[var(--color-on-primary)] border-[var(--color-accent)]'
                                    : isActive && step.decrypt
                                    ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)] border-[var(--color-primary)]'
                                    : 'bg-[var(--color-surface-inset)] text-[var(--color-text-muted)] border-[var(--color-border-subtle)]'
                                )}
                              >
                                {letter}
                              </span>
                            </td>
                          );
                        })}
                      </tr>
                    </tbody>
                  </table>
                </div>

                {step.isLetter ? (
                  <div className="flex items-center justify-center gap-3 text-sm sm:text-base font-mono ltr-island">
                    <span className="inline-flex items-center justify-center w-10 h-10 rounded-[var(--radius-control)] border border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-on-primary)] font-bold">
                      {step.char}
                    </span>
                    <span className="text-[var(--color-text-muted)]" aria-hidden="true">→</span>
                    <span className="inline-flex items-center justify-center w-10 h-10 rounded-[var(--radius-control)] border border-[var(--color-accent)] bg-[var(--color-accent)] text-[var(--color-on-primary)] font-bold">
                      {step.result}
                    </span>
                  </div>
                ) : null}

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
