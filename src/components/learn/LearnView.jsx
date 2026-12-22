import { useEffect, useState } from 'react';
import { Check, Lightbulb, Sparkles, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { loadLearnContent } from '../../content/learn/index.js';
import videosData from '../../content/videos.json';
import { Toggle } from '../ui/Toggle.jsx';
import { VideoFacade } from '../ui/VideoFacade.jsx';
import { Skeleton } from '../ui/Skeleton.jsx';

export function LearnView({ algorithmId }) {
  const { t } = useTranslation();
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [eli5, setEli5] = useState(false);

  useEffect(() => {
    let active = true;
    loadLearnContent(algorithmId)
      .then((data) => {
        if (active) {
          setContent(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setContent(null);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [algorithmId]);

  if (loading || !content) {
    return (
      <div className="max-w-[760px] space-y-4">
        <Skeleton height="h-6" width="w-40" />
        <Skeleton height="h-24" width="w-full" />
        <Skeleton height="h-36" width="w-full" />
      </div>
    );
  }

  const video = videosData[algorithmId] || null;

  return (
    <article className="max-w-[760px] space-y-10">
      {/* Compact ELI5 mode bar */}
      <div className="flex items-center justify-between gap-4 px-4 py-3.5 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="flex items-center gap-3">
          <Sparkles className="w-4 h-4 text-[var(--color-accent)] shrink-0" aria-hidden="true" />
          <span className="text-sm font-semibold text-[var(--color-text)]">{t('learn.eli5Toggle')}</span>
        </div>
        <Toggle checked={eli5} onChange={setEli5} label="" id="eli5-toggle" />
      </div>

      {/* Story — open editorial prose */}
      <section className="space-y-3">
        <h2 className="text-h2 text-[var(--color-text)]">
          {eli5 ? t('learn.eli5Toggle') : t('learn.storyTitle')}
        </h2>
        <p className="text-base leading-[1.75] text-[var(--color-text)]">
          {eli5 ? content.simpleExplanation : content.story}
        </p>
      </section>

      {/* Numbered steps */}
      <section className="space-y-4 pt-8 border-t border-[var(--color-border-subtle)]">
        <h2 className="text-h2 text-[var(--color-text)]">{t('learn.stepsTitle')}</h2>
        <ol className="space-y-3.5 list-none">
          {(content.steps || []).map((step, idx) => (
            <li key={idx} className="flex items-start gap-4">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-[6px] border border-[var(--color-primary)]/35 bg-[var(--color-primary-tint)] text-[var(--color-primary)] font-mono text-xs font-bold shrink-0 mt-0.5 ltr-island">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <span className="text-base leading-relaxed text-[var(--color-text)] pt-0.5">{step}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* Worked example table — inset technical well */}
      {content.example ? (
        <section className="space-y-4 pt-8 border-t border-[var(--color-border-subtle)]">
          <h2 className="text-h2 text-[var(--color-text)]">{t('learn.exampleTitle')}</h2>
          <div className="overflow-x-auto rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-inset)]">
            <table className="w-full text-sm border-collapse ltr-island">
              <thead>
                <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface)] text-start">
                  {content.example.headers.map((h, i) => (
                    <th key={i} className="py-3 px-4 text-start text-xs font-semibold text-[var(--color-text-muted)]">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {content.example.rows.map((row, ri) => (
                  <tr key={ri} className="border-b border-[var(--color-border-subtle)] last:border-b-0">
                    {row.map((cell, ci) => (
                      <td key={ci} className="py-3 px-4 font-mono text-[var(--color-text)] whitespace-nowrap">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {/* Strengths / Weaknesses split */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-8 border-t border-[var(--color-border-subtle)]">
        <div className="space-y-3">
          <h3 className="text-h3 text-[var(--color-status-secure)] flex items-center gap-2">
            <Check className="w-5 h-5" aria-hidden="true" />
            {t('learn.strengthsTitle')}
          </h3>
          <ul className="space-y-2.5 text-sm leading-relaxed text-[var(--color-text)]">
            {(content.strengths || []).map((item, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="text-[var(--color-status-secure)] mt-0.5 font-bold">+</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-h3 text-[var(--color-status-broken)] flex items-center gap-2">
            <X className="w-5 h-5" aria-hidden="true" />
            {t('learn.weaknessesTitle')}
          </h3>
          <ul className="space-y-2.5 text-sm leading-relaxed text-[var(--color-text)]">
            {(content.weaknesses || []).map((item, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="text-[var(--color-status-broken)] mt-0.5 font-bold">−</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Real-world uses */}
      <section className="space-y-3 pt-8 border-t border-[var(--color-border-subtle)]">
        <h3 className="text-h3 text-[var(--color-text)] flex items-center gap-2">
          <Lightbulb className="w-5 h-5 text-[var(--color-primary)]" aria-hidden="true" />
          {t('learn.usesTitle')}
        </h3>
        <ul className="space-y-2 text-sm leading-relaxed text-[var(--color-text)]">
          {(content.uses || []).map((item, i) => (
            <li key={i} className="flex items-start gap-2.5">
              <span className="text-[var(--color-primary)] mt-1">•</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Video */}
      <section className="space-y-4 pt-8 border-t border-[var(--color-border-subtle)]">
        <h2 className="text-h2 text-[var(--color-text)]">{t('learn.videoTitle')}</h2>
        <VideoFacade video={video} showChapters chaptersTitle={t('learn.chaptersTitle')} />
      </section>
    </article>
  );
}
