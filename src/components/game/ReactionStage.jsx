import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Flame, RotateCcw, Sparkles, TimerOff, Trophy, X, Zap } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '../ui/Button.jsx';
import { CharacterAvatar } from './CharacterAvatar.jsx';
import { cn } from '../../utils/cn.js';

const CONFETTI_SHARDS = [
  { left: '10%', delay: '0ms', color: '#29BDF8', rot: '22deg' },
  { left: '26%', delay: '80ms', color: '#22C55E', rot: '-18deg' },
  { left: '46%', delay: '40ms', color: '#FBBF24', rot: '42deg' },
  { left: '66%', delay: '120ms', color: '#3B82F6', rot: '-35deg' },
  { left: '84%', delay: '60ms', color: '#22C55E', rot: '16deg' },
];

/**
 * Messenger-style floating chat-head reaction popup.
 * Appears right where the player is standing (fixed corner overlay) with the
 * character's circular avatar icon + notification badge and a speech-bubble
 * message box opening right next to the avatar. Clicking the avatar toggles
 * the message bubble open/closed.
 */
export function ReactionStage({
  reaction,
  onDismiss,
  onNextRound,
  onRetryRound,
  isLastRound = false,
}) {
  const { t } = useTranslation();
  const [collapsedFor, setCollapsedFor] = useState(null);
  const expanded = collapsedFor !== reaction;

  if (!reaction) return null;

  const isWrong = reaction.type === 'wrong';
  const isTimeout = reaction.type === 'timeout';
  const isWin = reaction.type === 'win';
  const breakdown = reaction.scoreBreakdown || { total: 0, speedBonus: 0, streakBonus: 0 };

  const accentBorder = isWrong
    ? 'border-[#F43F5E]/65'
    : isTimeout
      ? 'border-[#F59E0B]/65'
      : 'border-[#22C55E]/65';

  const bubbleShadow = isWrong
    ? 'shadow-[0_18px_46px_-12px_rgba(244,63,94,0.42)]'
    : isTimeout
      ? 'shadow-[0_18px_46px_-12px_rgba(245,158,11,0.36)]'
      : 'shadow-[0_18px_46px_-12px_rgba(34,197,94,0.42)]';

  const headRing = isWrong
    ? 'ring-[#F43F5E] shadow-[0_10px_28px_-6px_rgba(244,63,94,0.55)]'
    : isTimeout
      ? 'ring-[#F59E0B] shadow-[0_10px_28px_-6px_rgba(245,158,11,0.5)]'
      : 'ring-[#22C55E] shadow-[0_10px_28px_-6px_rgba(34,197,94,0.5)]';

  const senderBadge = isWrong
    ? { label: t('game.eveLaughBadge'), icon: Zap, color: 'text-[#F43F5E] dark:text-[#FDA4AF]' }
    : isTimeout
      ? { label: t('game.timeoutTitle'), icon: TimerOff, color: 'text-[#D97706] dark:text-[#FCD34D]' }
      : { label: t('game.victoryBadge'), icon: Sparkles, color: 'text-[#16A34A] dark:text-[#86EFAC]' };

  const SenderIcon = senderBadge.icon;
  const senderLabel = isWin ? t('game.speakers.chief') : t('game.speakers.eve');

  const popup = (
    <div
      role={isWin ? 'status' : 'alert'}
      aria-live={isWin ? 'polite' : 'assertive'}
      className={cn(
        'fixed z-[90] end-3 sm:end-6 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] lg:bottom-6',
        'flex items-end gap-2.5 sm:gap-3 max-w-[calc(100vw-1.5rem)] pointer-events-none'
      )}
    >
      {/* Messenger speech-bubble message card next to the circular avatar */}
      {expanded ? (
        <div
          className={cn(
            'pointer-events-auto relative overflow-hidden w-[min(22rem,calc(100vw-5.75rem))] sm:w-[340px]',
            'rounded-[20px] rounded-ee-[6px] border bg-[var(--color-surface-raised)] p-4 text-[var(--color-text)]',
            accentBorder,
            bubbleShadow,
            'zd-bubble-open'
          )}
        >
          {/* Subtle confetti inside victory bubble */}
          {isWin ? (
            <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
              {CONFETTI_SHARDS.map((shard, i) => (
                <span
                  key={i}
                  className="zd-confetti-shard"
                  style={{
                    left: shard.left,
                    backgroundColor: shard.color,
                    animationDelay: shard.delay,
                    transform: `rotate(${shard.rot})`,
                  }}
                />
              ))}
            </div>
          ) : null}

          {/* Messenger header: sender + status tag + collapse button */}
          <div className="relative flex items-start justify-between gap-2 pb-2">
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-[var(--color-text)]">{senderLabel}</span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] shrink-0" aria-hidden="true" />
              </div>
              <div className={cn('inline-flex items-center gap-1 text-[11px] font-semibold', senderBadge.color)}>
                <SenderIcon className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>{senderBadge.label}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setCollapsedFor(reaction)}
              aria-label={t('common.close', { defaultValue: 'Minimize message' })}
              className="shrink-0 -mt-0.5 -me-1 p-1.5 rounded-full text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface)] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* Speech message body */}
          <div
            className={cn(
              'relative rounded-[16px] px-3.5 py-2.5 text-sm leading-relaxed border',
              isWrong
                ? 'bg-[#F43F5E]/10 border-[#F43F5E]/25 text-[var(--color-text)]'
                : isTimeout
                  ? 'bg-[#F59E0B]/10 border-[#F59E0B]/25 text-[var(--color-text)]'
                  : 'bg-[#22C55E]/10 border-[#22C55E]/25 text-[var(--color-text)]'
            )}
          >
            <p className="font-semibold">{reaction.message}</p>

            {isWrong ? (
              <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                {t('game.wrongFeedback', { count: reaction.attempts })}
              </p>
            ) : null}

            {isTimeout ? (
              <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                {t('game.timeoutBody')}
              </p>
            ) : null}

            {isWin ? (
              <div className="mt-2 space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[var(--radius-control)] bg-[#22C55E]/18 border border-[#22C55E]/40 text-xs font-mono font-bold text-[#15803D] dark:text-[#86EFAC] ltr-island zd-score-pop">
                    <Trophy className="w-3 h-3" aria-hidden="true" />
                    +{breakdown.total}
                  </span>
                  {breakdown.speedBonus > 0 ? (
                    <span className="px-2 py-0.5 rounded-[var(--radius-control)] bg-[var(--color-primary-tint)] border border-[var(--color-primary)]/35 text-[11px] font-mono text-[var(--color-primary)]">
                      {t('game.speedBonus')}: +{breakdown.speedBonus}
                    </span>
                  ) : null}
                  {breakdown.streakBonus > 0 ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[var(--radius-control)] bg-[#F59E0B]/18 border border-[#F59E0B]/40 text-[11px] font-mono text-[#B45309] dark:text-[#FCD34D]">
                      <Flame className="w-3 h-3" aria-hidden="true" />
                      +{breakdown.streakBonus}
                    </span>
                  ) : null}
                </div>
                <p className="text-xs text-[var(--color-text-muted)] font-mono ltr-island break-all">
                  {t('game.originalMessage')}: <strong className="text-[var(--color-text)]">{reaction.plaintext}</strong>
                </p>
              </div>
            ) : null}
          </div>

          {/* Action footer */}
          <div className="relative pt-3 flex items-center justify-end gap-2">
            {isWrong ? (
              <Button variant="secondary" icon={RotateCcw} onClick={onDismiss} className="w-full h-9 text-xs sm:text-sm">
                {t('game.tryAgain')}
              </Button>
            ) : null}
            {isTimeout ? (
              <Button variant="primary" icon={RotateCcw} onClick={onRetryRound} className="w-full h-9 text-xs sm:text-sm">
                {t('game.newChallenge')}
              </Button>
            ) : null}
            {isWin ? (
              <Button variant="primary" icon={Check} onClick={onNextRound} className="w-full h-9 text-xs sm:text-sm">
                {isLastRound ? t('game.continueAction') : t('game.nextRound')}
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Floating Messenger circular chat-head avatar icon */}
      <button
        type="button"
        onClick={() => setCollapsedFor((prev) => (prev === reaction ? null : reaction))}
        aria-expanded={expanded}
        aria-label={senderLabel}
        className={cn(
          'pointer-events-auto relative shrink-0 w-16 h-16 sm:w-[68px] sm:h-[68px] rounded-full p-0.5',
          'bg-[var(--color-surface-raised)] ring-[3px] cursor-pointer transition-transform duration-150 hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]',
          headRing,
          'zd-chathead-pop',
          isWrong || isTimeout ? 'zd-eve-laugh' : ''
        )}
      >
        <div className="w-full h-full rounded-full overflow-hidden flex items-center justify-center bg-[var(--color-surface)]">
          {isWin ? (
            <CharacterAvatar speaker="chief" mood="cheer" size={64} />
          ) : (
            <CharacterAvatar speaker="eve" mood="laugh" size={64} />
          )}
        </div>

        {/* Mini shocked Eve sticker on Victory chat head */}
        {isWin ? (
          <span
            aria-hidden="true"
            className="absolute -top-1.5 -start-2 w-8 h-8 rounded-full overflow-hidden bg-[var(--color-surface-raised)] ring-2 ring-[var(--color-border)] shadow-md"
          >
            <CharacterAvatar speaker="eve" mood="shock" size={32} />
          </span>
        ) : null}

        {/* Messenger-style floating reaction badge */}
        <span
          dir="ltr"
          aria-hidden="true"
          className={cn(
            'absolute -top-1.5 -end-1.5 px-1.5 min-w-[22px] h-[22px] inline-flex items-center justify-center rounded-full text-[10px] font-bold text-white shadow-md leading-none',
            isWrong ? 'bg-[#F43F5E]' : isTimeout ? 'bg-[#F59E0B]' : 'bg-[#22C55E]'
          )}
        >
          {expanded ? (isWrong ? 'HAHA!' : isTimeout ? '!' : '✓') : '1'}
        </span>

        {/* Active dot */}
        <span
          aria-hidden="true"
          className={cn(
            'absolute bottom-0.5 end-0.5 w-3.5 h-3.5 rounded-full border-2 border-[var(--color-surface-raised)]',
            isWrong ? 'bg-[#F43F5E]' : isTimeout ? 'bg-[#F59E0B]' : 'bg-[#22C55E]'
          )}
        />
      </button>
    </div>
  );

  if (typeof document === 'undefined') return popup;
  return createPortal(popup, document.body);
}
