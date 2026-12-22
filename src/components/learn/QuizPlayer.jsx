import { useEffect, useState } from 'react';
import { Award, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { loadQuizContent } from '../../content/quiz/index.js';
import { Card } from '../ui/Card.jsx';
import { Button } from '../ui/Button.jsx';
import { ProgressBar } from '../ui/ProgressBar.jsx';
import { ErrorMessage } from '../ui/ErrorMessage.jsx';
import { Skeleton } from '../ui/Skeleton.jsx';
import { cn } from '../../utils/cn.js';

export function QuizPlayer({ algorithmId }) {
  const { t } = useTranslation();
  const [questions, setQuestions] = useState(null);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    let active = true;
    loadQuizContent(algorithmId)
      .then((data) => {
        if (active) {
          setQuestions(Array.isArray(data) ? data : []);
          setIndex(0);
          setSelected(null);
          setScore(0);
          setFinished(false);
        }
      })
      .catch(() => {
        if (active) setQuestions([]);
      });
    return () => {
      active = false;
    };
  }, [algorithmId]);

  if (!questions) {
    return (
      <Card className="max-w-[760px] space-y-4">
        <Skeleton height="h-5" width="w-40" />
        <Skeleton height="h-16" width="w-full" />
        <Skeleton height="h-11" width="w-full" />
        <Skeleton height="h-11" width="w-full" />
      </Card>
    );
  }

  if (questions.length === 0) return null;

  const handleSelect = (optIdx) => {
    if (selected !== null) return;
    setSelected(optIdx);
    if (optIdx === questions[index].correctIndex) {
      setScore((s) => s + 1);
    }
  };

  const handleNext = () => {
    if (index >= questions.length - 1) {
      setFinished(true);
    } else {
      setIndex((i) => i + 1);
      setSelected(null);
    }
  };

  const handleRetry = () => {
    setIndex(0);
    setSelected(null);
    setScore(0);
    setFinished(false);
  };

  if (finished) {
    return (
      <Card className="relative overflow-hidden max-w-[640px] text-center space-y-5 py-10">
        <div className="zd-hero-grid absolute inset-0 opacity-45 pointer-events-none" aria-hidden="true" />
        <div className="relative mx-auto w-14 h-14 rounded-full bg-[var(--color-primary-tint)] border border-[var(--color-primary)]/40 flex items-center justify-center text-[var(--color-primary)] shadow-[0_0_24px_-6px_var(--color-glow-primary)]">
          <Award className="w-7 h-7" aria-hidden="true" />
        </div>
        <div className="relative space-y-1.5">
          <h2 className="text-h2 text-[var(--color-text)]">{t('quiz.scoreTitle')}</h2>
          <p className="text-base text-[var(--color-text-muted)]">
            {t('quiz.scoreSummary', { score, total: questions.length })}
          </p>
        </div>
        <div className="relative max-w-xs mx-auto pt-1">
          <ProgressBar
            value={score}
            max={questions.length}
            label={t('quiz.scoreTitle')}
            color={score >= questions.length - 1 ? 'var(--color-status-secure)' : 'var(--color-primary)'}
          />
        </div>
        <div className="relative pt-2">
          <Button variant="primary" icon={RotateCcw} onClick={handleRetry}>
            {t('quiz.retry')}
          </Button>
        </div>
      </Card>
    );
  }

  const current = questions[index];
  const answered = selected !== null;
  const isCorrect = selected === current.correctIndex;

  return (
    <Card className="max-w-[760px] space-y-6">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm text-[var(--color-text-muted)]">
          <span>{t('quiz.questionProgress', { current: index + 1, total: questions.length })}</span>
          <span className="font-mono ltr-island">
            {score} / {questions.length}
          </span>
        </div>
        <ProgressBar
          value={index + (answered ? 1 : 0)}
          max={questions.length}
          label={t('quiz.questionProgress', { current: index + 1, total: questions.length })}
        />
      </div>

      <h2 className="text-h3 text-[var(--color-text)]">{current.question}</h2>

      <div className="grid grid-cols-1 gap-3">
        {current.options.map((opt, optIdx) => {
          const isChosen = selected === optIdx;
          const isRight = optIdx === current.correctIndex;
          return (
            <button
              key={optIdx}
              type="button"
              disabled={answered}
              onClick={() => handleSelect(optIdx)}
              className={cn(
                'flex items-center justify-between gap-3 w-full min-h-12 px-4 py-3 rounded-[var(--radius-control)] border text-start text-sm sm:text-base transition-colors duration-150',
                !answered &&
                  'border-[var(--color-border)] bg-[var(--color-input-bg)] text-[var(--color-text)] hover:bg-[var(--color-surface-raised)] hover:border-[var(--color-primary-border-hover)]',
                answered && isRight && 'border-[var(--color-status-secure)] bg-[var(--color-status-secure-bg)] text-[var(--color-text)] font-medium',
                answered && isChosen && !isRight && 'border-[var(--color-status-broken)] bg-[var(--color-status-broken-bg)] text-[var(--color-text)]',
                answered && !isChosen && !isRight && 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] opacity-70'
              )}
            >
              <span>{opt}</span>
              {answered && isRight ? (
                <CheckCircle2 className="w-5 h-5 shrink-0 text-[var(--color-status-secure)]" aria-hidden="true" />
              ) : null}
              {answered && isChosen && !isRight ? (
                <XCircle className="w-5 h-5 shrink-0 text-[var(--color-status-broken)]" aria-hidden="true" />
              ) : null}
            </button>
          );
        })}
      </div>

      {answered ? (
        <div className="space-y-4">
          <ErrorMessage
            variant={isCorrect ? 'success' : 'error'}
            message={`${isCorrect ? t('quiz.correct') : t('quiz.incorrect')} ${current.explanation}`}
          />
          <div className="flex justify-end">
            <Button variant="primary" onClick={handleNext}>
              {index >= questions.length - 1 ? t('quiz.finishQuiz') : t('quiz.nextQuestion')}
            </Button>
          </div>
        </div>
      ) : null}
    </Card>
  );
}
