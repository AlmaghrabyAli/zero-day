import { useEffect, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';
import { Card } from '../ui/Card.jsx';
import { Button } from '../ui/Button.jsx';
import { CharacterAvatar } from './CharacterAvatar.jsx';

export function DialogueBox({ lines = [], onComplete }) {
  const { t, i18n } = useTranslation();
  const { reducedMotion } = useReducedMotion();
  const lang = i18n.language === 'ar' ? 'ar' : 'en';

  const [lineIdx, setLineIdx] = useState(0);
  const [typedCount, setTypedCount] = useState(0);

  const currentLine = lines[lineIdx];
  const fullText = currentLine?.text?.[lang] || currentLine?.text?.en || '';
  const visibleCount = reducedMotion ? fullText.length : typedCount;
  const isTyping = visibleCount < fullText.length;

  useEffect(() => {
    if (reducedMotion || !fullText) return undefined;
    const timer = setInterval(() => {
      setTypedCount((prev) => {
        if (prev >= fullText.length) {
          clearInterval(timer);
          return prev;
        }
        return prev + 2;
      });
    }, 22);
    return () => clearInterval(timer);
  }, [lineIdx, fullText, reducedMotion]);

  if (!currentLine) return null;

  const handleNext = () => {
    if (isTyping) {
      setTypedCount(fullText.length);
      return;
    }
    if (lineIdx + 1 < lines.length) {
      setLineIdx(lineIdx + 1);
      setTypedCount(0);
    } else {
      onComplete();
    }
  };

  return (
    <Card raised className="max-w-3xl space-y-5">
      <div className="flex items-start gap-4 sm:gap-5">
        <div className="shrink-0 p-1 rounded-full border border-[var(--color-primary)]/35 bg-[var(--color-surface-inset)]">
          <CharacterAvatar speaker={currentLine.speaker} size={60} />
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-[var(--color-primary)]">
              {t(`game.speakers.${currentLine.speaker}`)}
            </span>
            <span className="text-xs font-mono text-[var(--color-text-muted)] ltr-island">
              {lineIdx + 1} / {lines.length}
            </span>
          </div>
          <p className="text-base leading-relaxed text-[var(--color-text)] min-h-[3.5rem]">
            {fullText.slice(0, visibleCount)}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 pt-4 border-t border-[var(--color-border-subtle)]">
        <Button variant="ghost" onClick={onComplete}>
          {t('game.skipDialogue')}
        </Button>
        <div className="hidden sm:flex items-center gap-1.5" aria-hidden="true">
          {lines.map((_, idx) => (
            <span
              key={idx}
              className="h-1.5 rounded-full transition-[width,background-color] duration-200"
              style={{
                width: idx === lineIdx ? '20px' : '6px',
                backgroundColor: idx <= lineIdx ? 'var(--color-primary)' : 'var(--color-border)',
              }}
            />
          ))}
        </div>
        <Button variant="primary" iconEnd={ChevronRight} onClick={handleNext}>
          {t('game.nextDialogue')}
        </Button>
      </div>
    </Card>
  );
}
