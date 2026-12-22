import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Play, RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { runEnigma, validatePlugboard } from '../../crypto/enigma/enigma.js';
import { ALLOWED_ROTORS } from '../../crypto/enigma/rotors.js';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';
import { Card } from '../ui/Card.jsx';
import { Button } from '../ui/Button.jsx';
import { Input } from '../ui/Input.jsx';
import { Textarea } from '../ui/Textarea.jsx';
import { ExampleButton } from '../cipher/ExampleButton.jsx';
import { EducationalNotice } from '../cipher/EducationalNotice.jsx';
import { RotorWindow } from './RotorWindow.jsx';
import { Lampboard } from './Lampboard.jsx';
import { KeyboardPad } from './KeyboardPad.jsx';
import { OutputScreen } from './OutputScreen.jsx';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function shiftLetter(ch, delta) {
  const idx = ALPHABET.indexOf(ch);
  if (idx < 0) return 'A';
  return ALPHABET[(idx + delta + 26) % 26];
}

function CornerScrew({ className = '' }) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute w-2.5 h-2.5 rounded-full border border-[#3d4657] bg-[#1a202b] shadow-inner ${className}`}
    >
      <span className="block w-full h-px bg-[#0b0e13] rotate-45 translate-y-[4px]" />
    </span>
  );
}

export function EnigmaMachine() {
  const { t } = useTranslation();
  const { reducedMotion } = useReducedMotion();

  const [rotors, setRotors] = useState(['I', 'II', 'III']);
  const [startPos, setStartPos] = useState(['A', 'A', 'A']);
  const [currentPos, setCurrentPos] = useState(['A', 'A', 'A']);
  const [plugboard, setPlugboard] = useState('');
  const [plugError, setPlugError] = useState(null);

  const [inputText, setInputText] = useState('');
  const [outputText, setOutputText] = useState('');
  const [litLetter, setLitLetter] = useState(null);
  const [lastStep, setLastStep] = useState(null);
  const [animating, setAnimating] = useState(false);

  const timerRef = useRef(null);

  useEffect(() => () => clearInterval(timerRef.current), []);

  const handlePlugboardChange = (val) => {
    setPlugboard(val);
    const err = validatePlugboard(val);
    setPlugError(err ? t(err) : null);
  };

  const handleRotorChange = (slotIdx, nextId) => {
    setRotors((prev) => {
      const next = [...prev];
      const existingIdx = next.indexOf(nextId);
      if (existingIdx !== -1 && existingIdx !== slotIdx) {
        next[existingIdx] = next[slotIdx];
      }
      next[slotIdx] = nextId;
      return next;
    });
  };

  const handleRotorStep = (slotIdx, delta) => {
    setCurrentPos((prev) => {
      const next = [...prev];
      next[slotIdx] = shiftLetter(next[slotIdx], delta);
      return next;
    });
    if (!outputText) {
      setStartPos((prev) => {
        const next = [...prev];
        next[slotIdx] = shiftLetter(next[slotIdx], delta);
        return next;
      });
    }
  };

  const handleReset = () => {
    clearInterval(timerRef.current);
    setAnimating(false);
    setCurrentPos([...startPos]);
    setOutputText('');
    setLitLetter(null);
    setLastStep(null);
  };

  const handlePressKey = (letter) => {
    if (plugError) return;
    const res = runEnigma(letter, {
      rotors,
      positions: currentPos.join(''),
      plugboard,
    });
    if (!res.ok) {
      setPlugError(t(res.errorKey));
      return;
    }
    const step = res.meta.steps[0];
    setCurrentPos(res.meta.endPositions);
    setOutputText((prev) => prev + res.output);
    setLitLetter(step ? step.output : null);
    setLastStep(step || null);
  };

  const handleRunBatch = () => {
    clearInterval(timerRef.current);
    if (!inputText.trim() || plugError) return;

    const res = runEnigma(inputText, {
      rotors,
      positions: startPos.join(''),
      plugboard,
    });
    if (!res.ok) {
      setPlugError(t(res.errorKey));
      return;
    }

    const steps = res.meta.steps;
    if (!steps.length || reducedMotion) {
      setCurrentPos(res.meta.endPositions);
      setOutputText(res.output);
      const last = steps[steps.length - 1] || null;
      setLitLetter(last?.output || null);
      setLastStep(last);
      return;
    }

    setAnimating(true);
    setOutputText('');
    setCurrentPos([...startPos]);
    let idx = 0;
    let built = '';

    timerRef.current = setInterval(() => {
      const s = steps[idx];
      if (!s) {
        clearInterval(timerRef.current);
        setOutputText(res.output);
        setAnimating(false);
        return;
      }
      built += s.output;
      setOutputText(built);
      setCurrentPos(s.positions);
      setLitLetter(s.output);
      setLastStep(s);
      idx += 1;
      if (idx >= steps.length) {
        clearInterval(timerRef.current);
        setOutputText(res.output);
        setAnimating(false);
      }
    }, 260);
  };

  const handleExample = () => {
    clearInterval(timerRef.current);
    setAnimating(false);
    setRotors(['I', 'II', 'III']);
    setStartPos(['A', 'A', 'A']);
    setCurrentPos(['A', 'A', 'A']);
    setPlugboard('');
    setPlugError(null);
    setInputText('AAAAA');
    setOutputText('');
    setLitLetter(null);
    setLastStep(null);
  };

  const rotorLabels = [t('enigma.rotorLeft'), t('enigma.rotorMiddle'), t('enigma.rotorRight')];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Brushed vintage mechanical Enigma housing — always LTR */}
      <div className="lg:col-span-8">
        <div
          dir="ltr"
          className="ltr-island zd-enigma-chassis relative rounded-[var(--radius-modal)] border border-[var(--machine-edge)] p-4 sm:p-7 space-y-6"
        >
          {/* Machined corner fasteners */}
          <CornerScrew className="top-3 start-3" />
          <CornerScrew className="top-3 end-3" />
          <CornerScrew className="bottom-3 start-3" />
          <CornerScrew className="bottom-3 end-3" />

          {/* Top brass nameplate + Reflector B label */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 pb-4 border-b border-[var(--machine-brass)]/25">
            <h2
              dir="auto"
              className="text-base sm:text-lg font-bold tracking-[0.06em] text-[var(--machine-brass)]"
            >
              {t('enigma.machineTitle')}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <span
                dir="auto"
                className="px-2.5 py-1 rounded-[6px] border border-[var(--machine-brass)]/45 bg-[var(--machine-panel-deep)] text-[11px] font-mono text-[var(--machine-brass)] whitespace-nowrap"
              >
                {t('enigma.reflectorFixed')}
              </span>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 min-h-8 px-3 py-1 rounded-[6px] border border-[var(--machine-edge)] bg-[var(--machine-key)] text-xs font-medium text-[#EDF2F8] hover:border-[var(--machine-brass)] transition-colors duration-150 whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span dir="auto">{t('enigma.resetRotors')}</span>
              </button>
            </div>
          </div>

          {/* Three Rotor Windows */}
          <div className="grid grid-cols-3 gap-2 sm:flex sm:items-end sm:justify-center sm:gap-10 py-1">
            {rotors.map((rotorId, idx) => (
              <RotorWindow
                key={idx}
                label={rotorLabels[idx]}
                rotorId={rotorId}
                letter={currentPos[idx]}
                usedRotors={rotors}
                onStep={(delta) => handleRotorStep(idx, delta)}
                onRotorChange={(nextId) => handleRotorChange(idx, nextId)}
              />
            ))}
          </div>

          {/* Recessed Output Tape */}
          <OutputScreen
            label={t('enigma.outputTape')}
            output={outputText}
            onClear={() => {
              setOutputText('');
              setLitLetter(null);
              setLastStep(null);
            }}
          />

          {/* Lampboard */}
          <div
            className="rounded-[12px] border border-[var(--machine-edge)] p-3.5 sm:p-5 space-y-3"
            style={{
              backgroundColor: '#0e1219',
              boxShadow: 'inset 0 2px 10px rgba(0, 0, 0, 0.72)',
            }}
          >
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#94A6C0]">
              <span>{t('enigma.lampboard')}</span>
              {litLetter ? (
                <span className="font-mono text-[var(--machine-lamp-on)]">
                  {t('enigma.lastLit')}: {litLetter}
                </span>
              ) : null}
            </div>
            <Lampboard litLetter={litLetter} label={t('enigma.lampboard')} />
          </div>

          {/* Keyboard Pad */}
          <div
            className="rounded-[12px] border border-[var(--machine-edge)] p-3.5 sm:p-5 space-y-3"
            style={{
              backgroundColor: '#11161e',
              boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.04)',
            }}
          >
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#94A6C0]">
              {t('enigma.keyboard')}
            </span>
            <KeyboardPad onPress={handlePressKey} disabled={animating || Boolean(plugError)} label={t('enigma.keyboard')} />
          </div>

          {/* Live Signal Path */}
          {lastStep?.path ? (
            <div className="rounded-[10px] border border-[var(--machine-brass)]/35 bg-[#090c11] p-3.5 space-y-2 shadow-inner">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--machine-brass)]">
                {t('enigma.signalPath')}
              </span>
              <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs text-[#EDF2F8]">
                {[
                  lastStep.path.input,
                  lastStep.path.plugIn,
                  lastStep.path.rightIn,
                  lastStep.path.middleIn,
                  lastStep.path.leftIn,
                  `[B:${lastStep.path.reflector}]`,
                  lastStep.path.leftOut,
                  lastStep.path.middleOut,
                  lastStep.path.rightOut,
                  lastStep.path.plugOut,
                ].map((node, i) => (
                  <span key={i} className="inline-flex items-center gap-1">
                    {i > 0 ? <ArrowRight className="w-3 h-3 text-[var(--machine-brass)]/75" aria-hidden="true" /> : null}
                    <span className={i === 0 || i === 9 ? 'text-[var(--machine-lamp-on)] font-bold' : ''}>{node}</span>
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Standard Zero Day Controls Side Panel */}
      <div className="lg:col-span-4 space-y-4">
        <EducationalNotice status="educational" />

        <Card className="space-y-4">
          <Textarea
            id="enigma-batch-input"
            label={t('tryPanel.inputLabel')}
            placeholder={t('enigma.batchPlaceholder')}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onClear={() => setInputText('')}
            dir="ltr"
          />

          <Input
            id="enigma-plugboard"
            label={t('fields.enigma.plugboard.label')}
            helper={t('fields.enigma.plugboard.helper')}
            error={plugError}
            value={plugboard}
            onChange={(e) => handlePlugboardChange(e.target.value)}
            placeholder={t('enigma.plugboardPlaceholder')}
            mono
            dir="ltr"
          />

          <div className="flex flex-col gap-2">
            <Button
              variant="primary"
              icon={Play}
              loading={animating}
              disabled={!inputText.trim() || Boolean(plugError)}
              fullWidth
              onClick={handleRunBatch}
            >
              {t('enigma.animateText')}
            </Button>
            <ExampleButton onClick={handleExample} className="w-full" />
          </div>

          <div className="border-t border-[var(--color-border-subtle)] pt-3.5 space-y-2 text-xs text-[var(--color-text-muted)] leading-relaxed">
            <p>{t('enigma.reciprocalNote')}</p>
            <p>{t('enigma.ringFixed')} · {t('enigma.doubleStepNote')}</p>
            <p className="font-mono ltr-island text-[var(--color-text)]/80">
              Rotors: {ALLOWED_ROTORS.join(' / ')} → Start: {startPos.join('')}
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
