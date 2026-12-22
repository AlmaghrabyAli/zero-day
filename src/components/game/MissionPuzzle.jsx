import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Flame, Lightbulb, RefreshCw, Timer, TimerOff, Trophy, Unlock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card } from '../ui/Card.jsx';
import { Button } from '../ui/Button.jsx';
import { Input } from '../ui/Input.jsx';
import { NumberStepper } from '../ui/NumberStepper.jsx';
import { ProgressBar } from '../ui/ProgressBar.jsx';
import { CharacterAvatar } from './CharacterAvatar.jsx';
import { Vault3D } from './Vault3D.jsx';
import { ReactionStage } from './ReactionStage.jsx';
import {
  computeMissionStars,
  computeRoundPoints,
  decryptGameCandidate,
  generateGameRound,
  normalizeAnswer,
} from './puzzleGenerator.js';

function interpolateTemplate(text, vars = {}) {
  return String(text ?? '').replace(/\{\{(\w+)\}\}/g, (_, k) =>
    vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : ''
  );
}

function pickRandomLine(lines, fallback = '') {
  if (!Array.isArray(lines) || lines.length === 0) return fallback;
  return lines[Math.floor(Math.random() * lines.length)];
}

export function MissionPuzzle({ mission, onWin, onStreakUpdate }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'ar' ? 'ar' : 'en';
  const totalRounds = mission.rounds || 3;

  const [roundIndex, setRoundIndex] = useState(1);
  const [round, setRound] = useState(null);
  const [usedPlaintexts, setUsedPlaintexts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Player inputs across all 6 ciphers
  const [answer, setAnswer] = useState('');
  const [shiftGuess, setShiftGuess] = useState(1);
  const [railsGuess, setRailsGuess] = useState(2);
  const [keyGuess, setKeyGuess] = useState('');
  const [matrixText, setMatrixText] = useState('3,3,2,5');
  const [rsaD, setRsaD] = useState('');
  const [preview, setPreview] = useState('');

  // Scoring, timer & reaction state
  const [hintsUsedRound, setHintsUsedRound] = useState(0);
  const [wrongAttemptsRound, setWrongAttemptsRound] = useState(0);
  const [totalHintsUsed, setTotalHintsUsed] = useState(0);
  const [totalWrongAttempts, setTotalWrongAttempts] = useState(0);
  const [levelScore, setLevelScore] = useState(0);
  const [streak, setStreak] = useState(0);

  const [timerEnabled, setTimerEnabled] = useState(true);
  const [timeLeft, setTimeLeft] = useState(mission.timerSeconds || 75);
  const [reaction, setReaction] = useState(null);
  const [vaultStatus, setVaultStatus] = useState('locked');

  const shakeTimerRef = useRef(null);

  const loadRound = useCallback(
    async (targetRound, excludeList = []) => {
      setLoading(true);
      setReaction(null);
      setVaultStatus('locked');
      setAnswer('');
      setPreview('');
      setKeyGuess('');
      setRsaD('');
      setShiftGuess(1);
      setRailsGuess(2);
      setHintsUsedRound(0);
      setWrongAttemptsRound(0);
      setTimeLeft(mission.timerSeconds || 75);

      const next = await generateGameRound(mission.cipherId, targetRound, excludeList);
      setRound(next);
      setUsedPlaintexts((prev) => [...prev, next.plaintext]);
      setLoading(false);
    },
    [mission.cipherId, mission.timerSeconds]
  );

  useEffect(() => {
    let active = true;
    generateGameRound(mission.cipherId, 1, []).then((next) => {
      if (!active) return;
      setRound(next);
      setUsedPlaintexts([next.plaintext]);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [mission.cipherId]);

  // Countdown timer
  useEffect(() => {
    if (!timerEnabled || loading || reaction?.type === 'win' || reaction?.type === 'timeout') {
      return undefined;
    }
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          const timeoutLines = t('game.timeoutTaunts', { returnObjects: true });
          setStreak(0);
          setVaultStatus('shaking');
          setReaction({
            type: 'timeout',
            message: pickRandomLine(timeoutLines, t('game.timeoutBody')),
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerEnabled, loading, reaction?.type, t]);

  useEffect(() => () => {
    if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
  }, []);

  const triggerWrongReaction = (customMessage = null) => {
    const nextWrongRound = wrongAttemptsRound + 1;
    const nextWrongTotal = totalWrongAttempts + 1;
    setWrongAttemptsRound(nextWrongRound);
    setTotalWrongAttempts(nextWrongTotal);
    setStreak(0);
    setVaultStatus('shaking');

    const taunts = t('game.taunts', { returnObjects: true });
    setReaction({
      type: 'wrong',
      attempts: nextWrongRound,
      message: customMessage || pickRandomLine(taunts, t('game.wrongFeedback', { count: nextWrongRound })),
    });

    if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
    shakeTimerRef.current = window.setTimeout(() => {
      setVaultStatus((cur) => (cur === 'shaking' ? 'locked' : cur));
    }, 1400);
  };

  const evaluateWin = (candidateText) => {
    if (!round) return false;
    if (normalizeAnswer(candidateText) === normalizeAnswer(round.expectedAnswer)) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      if (onStreakUpdate) onStreakUpdate(nextStreak);

      const breakdown = computeRoundPoints({
        basePoints: mission.basePoints || 100,
        timeLeft,
        timerEnabled,
        streak: nextStreak,
        hintsUsed: hintsUsedRound,
        wrongAttempts: wrongAttemptsRound,
      });

      const nextScore = levelScore + breakdown.total;
      setLevelScore(nextScore);
      setVaultStatus('unlocked');

      const cheers = t('game.cheers', { returnObjects: true });
      setReaction({
        type: 'win',
        plaintext: round.plaintext,
        scoreBreakdown: breakdown,
        nextScore,
        message: pickRandomLine(cheers, t('game.resultTitle')),
      });
      return true;
    }
    triggerWrongReaction();
    return false;
  };

  const handleDecodeWithKey = async () => {
    if (!round) return;
    const res = await decryptGameCandidate(round, {
      shift: shiftGuess,
      rails: railsGuess,
      key: keyGuess,
      matrixText,
      rsaD,
    });
    if (!res.ok) {
      triggerWrongReaction(t(res.errorKey));
      return;
    }
    setPreview(res.output);
    setAnswer(res.output);
    evaluateWin(res.output);
  };

  const handleSubmitAnswer = (e) => {
    e.preventDefault();
    evaluateWin(answer);
  };

  const handleRevealHint = () => {
    if (hintsUsedRound < mission.hints.length) {
      setHintsUsedRound((h) => h + 1);
      setTotalHintsUsed((h) => h + 1);
    }
  };

  const handleNextRound = () => {
    if (roundIndex >= totalRounds) {
      const stars = computeMissionStars(totalHintsUsed, totalWrongAttempts);
      onWin({ stars, score: levelScore, streak });
      return;
    }
    const nextRoundNum = roundIndex + 1;
    setRoundIndex(nextRoundNum);
    loadRound(nextRoundNum, usedPlaintexts);
  };

  const handleFreshCipher = () => {
    loadRound(roundIndex, usedPlaintexts);
  };

  const timerPct = Math.max(0, Math.min(100, (timeLeft / (mission.timerSeconds || 75)) * 100));
  const timerLow = timerEnabled && timeLeft <= 15;

  return (
    <div className="max-w-4xl space-y-5">
      {/* Top arcade HUD strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5">
          <span className="block text-[11px] text-[var(--color-text-muted)]">
            {t('game.roundProgress', { current: roundIndex, total: totalRounds })}
          </span>
          <div className="flex items-center gap-1.5 pt-1.5">
            {Array.from({ length: totalRounds }, (_, i) => {
              const step = i + 1;
              const cleared = step < roundIndex || (step === roundIndex && reaction?.type === 'win');
              const active = step === roundIndex && reaction?.type !== 'win';
              return (
                <span
                  key={step}
                  className={`h-2 flex-1 rounded-full transition-colors ${
                    cleared
                      ? 'bg-[#22C55E]'
                      : active
                        ? 'bg-[var(--color-primary)]'
                        : 'bg-[var(--color-border)]'
                  }`}
                />
              );
            })}
          </div>
        </div>

        <div className="rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div>
            <span className="block text-[11px] text-[var(--color-text-muted)]">{t('game.scoreLabel')}</span>
            <span className="font-mono text-lg font-bold text-[var(--color-primary)] ltr-island">
              {levelScore}
            </span>
          </div>
          <Trophy className="w-4 h-4 text-[var(--color-status-legacy)]" aria-hidden="true" />
        </div>

        <div className="rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div>
            <span className="block text-[11px] text-[var(--color-text-muted)]">{t('game.streakLabel')}</span>
            <span className="font-mono text-lg font-bold text-[var(--color-status-legacy)] ltr-island">
              {streak}×
            </span>
          </div>
          <Flame className={`w-4 h-4 ${streak > 0 ? 'text-[#F59E0B]' : 'text-[var(--color-text-muted)]'}`} aria-hidden="true" />
        </div>

        <button
          type="button"
          onClick={() => setTimerEnabled((v) => !v)}
          className={`rounded-[var(--radius-control)] border px-3.5 py-2.5 flex items-center justify-between gap-2 text-start transition-colors ${
            timerLow
              ? 'border-[#F43F5E]/60 bg-[#F43F5E]/10'
              : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-primary)]/45'
          }`}
        >
          <div className="flex-1 min-w-0">
            <span className="block text-[11px] text-[var(--color-text-muted)]">
              {timerEnabled ? t('game.timerLabel') : t('game.timerOff')}
            </span>
            <span className={`font-mono text-lg font-bold ltr-island ${timerLow ? 'text-[#F43F5E]' : 'text-[var(--color-text)]'}`}>
              {timerEnabled ? `${timeLeft}s` : '∞'}
            </span>
          </div>
          {timerEnabled ? (
            <Timer className={`w-4 h-4 shrink-0 ${timerLow ? 'text-[#F43F5E]' : 'text-[var(--color-primary)]'}`} aria-hidden="true" />
          ) : (
            <TimerOff className="w-4 h-4 shrink-0 text-[var(--color-text-muted)]" aria-hidden="true" />
          )}
        </button>
      </div>

      {timerEnabled ? (
        <ProgressBar
          value={timerPct}
          max={100}
          label={t('game.timerLabel')}
          color={timerLow ? '#F43F5E' : 'var(--color-primary)'}
        />
      ) : null}

      {/* Reactive Eve taunt / Victory burst / Timeout panel */}
      <ReactionStage
        reaction={reaction}
        onDismiss={() => setReaction(null)}
        onNextRound={handleNextRound}
        onRetryRound={handleFreshCipher}
        isLastRound={roundIndex >= totalRounds}
      />

      {/* Interactive 3D Vault Stage */}
      <Vault3D
        round={round}
        status={vaultStatus}
        shiftGuess={shiftGuess}
        railsGuess={railsGuess}
        keyGuess={keyGuess}
        matrixText={matrixText}
        rsaD={rsaD}
      />

      {/* Intercepted ciphertext readout */}
      <div className="rounded-[var(--radius-card)] border border-[var(--color-primary)]/35 bg-[var(--color-surface-inset)] p-5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-h3 text-[var(--color-text)]">{t('game.puzzleTitle')}</h2>
          <Button variant="ghost" icon={RefreshCw} onClick={handleFreshCipher}>
            {t('game.newChallenge')}
          </Button>
        </div>

        {round?.cipherId === 'rsa' ? (
          <div className="space-y-1.5">
            <p className="font-mono text-xs text-[var(--color-text-muted)] ltr-island">
              {t('game.rsaFactorHint', { n: round.params.n, e: round.params.e })}
            </p>
            <p className="text-xs text-[var(--color-text-muted)]">{t('game.rsaTargetHint')}</p>
          </div>
        ) : null}

        <div className="pt-1 font-mono text-lg sm:text-xl tracking-[0.08em] text-[var(--color-primary)] break-words ltr-island">
          {loading || !round ? '…' : round.ciphertext}
        </div>
        <p className="text-xs text-[var(--color-text-muted)]">{t('game.runtimeNote')}</p>
      </div>

      {/* Controls workbench */}
      <Card className="space-y-5">
        <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">{t('game.decodeHint')}</p>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
          <div className="flex-1">
            {mission.cipherId === 'caesar' ? (
              <NumberStepper
                id="game-caesar-shift"
                label={t('game.shiftGuessLabel')}
                value={shiftGuess}
                min={1}
                max={25}
                onChange={setShiftGuess}
              />
            ) : null}

            {mission.cipherId === 'rail-fence' ? (
              <NumberStepper
                id="game-rail-count"
                label={t('game.railsGuessLabel')}
                value={railsGuess}
                min={2}
                max={6}
                onChange={setRailsGuess}
              />
            ) : null}

            {mission.cipherId === 'vigenere' || mission.cipherId === 'playfair' ? (
              <Input
                id="game-keyword-input"
                label={t('game.keyGuessLabel')}
                value={keyGuess}
                onChange={(e) => setKeyGuess(e.target.value)}
                mono
                dir="ltr"
                placeholder="e.g. KEY"
              />
            ) : null}

            {mission.cipherId === 'hill' ? (
              <Input
                id="game-hill-matrix"
                label={t('game.matrixGuessLabel')}
                value={matrixText}
                onChange={(e) => setMatrixText(e.target.value)}
                mono
                dir="ltr"
                placeholder="3,3,2,5"
              />
            ) : null}

            {mission.cipherId === 'rsa' ? (
              <Input
                id="game-rsa-d"
                label={t('game.rsaKeyLabel')}
                value={rsaD}
                onChange={(e) => setRsaD(e.target.value)}
                mono
                dir="ltr"
                placeholder="e.g. 103"
              />
            ) : null}
          </div>

          <Button
            variant="secondary"
            icon={Unlock}
            onClick={handleDecodeWithKey}
            disabled={loading || reaction?.type === 'win'}
          >
            {t('game.decodeButton')}
          </Button>
        </div>

        {preview ? (
          <div className="p-3.5 rounded-[var(--radius-control)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)]">
            <span className="block text-xs text-[var(--color-text-muted)] mb-1">
              {t('game.previewLabel')}
            </span>
            <p className="font-mono text-sm text-[var(--color-text)] break-words ltr-island">
              {preview}
            </p>
          </div>
        ) : null}

        <form onSubmit={handleSubmitAnswer} className="pt-5 border-t border-[var(--color-border-subtle)] space-y-3">
          <Input
            id="game-answer-input"
            label={t('game.answerLabel')}
            placeholder={t('game.answerPlaceholder')}
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            mono
            dir="ltr"
          />

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <Button
              type="submit"
              variant="primary"
              icon={Check}
              disabled={loading || reaction?.type === 'win'}
            >
              {t('game.checkAnswer')}
            </Button>
            <Button
              variant="ghost"
              icon={Lightbulb}
              disabled={hintsUsedRound >= mission.hints.length || reaction?.type === 'win'}
              onClick={handleRevealHint}
            >
              {t('game.getHint', { used: hintsUsedRound, total: mission.hints.length })}
            </Button>
          </div>
        </form>
      </Card>

      {/* Revealed dynamic hints from Pixel */}
      {hintsUsedRound > 0 && round ? (
        <div className="space-y-2.5">
          {mission.hints.slice(0, hintsUsedRound).map((h, i) => (
            <div
              key={i}
              className="flex items-start gap-3 p-3.5 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-raised)]"
            >
              <CharacterAvatar speaker="pixel" mood="idle" size={40} className="shrink-0" />
              <p className="text-sm text-[var(--color-text)] leading-relaxed pt-1.5">
                {interpolateTemplate(h[lang] || h.en, round.hintVars)}
              </p>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
