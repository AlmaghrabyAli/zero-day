import { useRef, useState } from 'react';
import { Play, VideoOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../utils/cn.js';

export function parseTimestampToSeconds(timeStr) {
  const parts = String(timeStr ?? '0')
    .trim()
    .split(':')
    .map(Number);
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return 0;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return parts[0] || 0;
}

function toNoCookieEmbedUrl(url, startSeconds = 0, autoplay = false) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    const params = new URLSearchParams({
      rel: '0',
      modestbranding: '1',
      playsinline: '1',
    });
    if (autoplay) params.set('autoplay', '1');
    if (startSeconds > 0) params.set('start', String(Math.floor(startSeconds)));
    const query = params.toString();

    if (parsed.hostname.includes('youtube-nocookie.com')) {
      const base = parsed.origin + parsed.pathname;
      return `${base}?${query}`;
    }
    if (parsed.hostname.includes('youtube.com')) {
      const id = parsed.searchParams.get('v');
      if (id) return `https://www.youtube-nocookie.com/embed/${id}?${query}`;
    }
    if (parsed.hostname === 'youtu.be') {
      const id = parsed.pathname.slice(1);
      if (id) return `https://www.youtube-nocookie.com/embed/${id}?${query}`;
    }
    return null;
  } catch {
    return null;
  }
}

export function VideoFacade({ video, className = '', showChapters = false, chaptersTitle = null }) {
  const { t } = useTranslation();
  const [startSeconds, setStartSeconds] = useState(0);
  const [autoplay, setAutoplay] = useState(false);
  const [playNonce, setPlayNonce] = useState(0);
  const [activeTime, setActiveTime] = useState(null);
  const containerRef = useRef(null);

  const embedUrl = toNoCookieEmbedUrl(video?.url, startSeconds, autoplay);
  const hasChapters = showChapters && Array.isArray(video?.chapters) && video.chapters.length > 0;
  const metaLine = [
    video?.channel,
    video?.language === 'ar' ? 'العربية' : video?.language === 'en' ? 'English' : null,
    video?.duration,
  ]
    .filter(Boolean)
    .join(' · ');

  const handleJump = (ch) => {
    const seconds = parseTimestampToSeconds(ch.time);
    setStartSeconds(seconds);
    setActiveTime(ch.time);
    setAutoplay(true);
    setPlayNonce((n) => n + 1);
    if (containerRef.current && typeof containerRef.current.scrollIntoView === 'function') {
      containerRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  if (!video || !embedUrl) {
    return (
      <div
        className={cn(
          'flex flex-col items-center justify-center gap-2 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface-raised)] px-6 py-10 text-center',
          className
        )}
      >
        <VideoOff className="w-8 h-8 text-[var(--color-text-muted)]" aria-hidden="true" />
        <p className="text-sm font-medium text-[var(--color-text)]">{t('common.videoComingSoon')}</p>
        {video?.note ? (
          <p className="text-xs text-[var(--color-text-muted)] max-w-sm">{video.note}</p>
        ) : null}
      </div>
    );
  }

  return (
    <div ref={containerRef} className={cn('space-y-4', className)}>
      <div className="space-y-2.5">
        <div className="relative aspect-video w-full overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface-inset)]">
          <iframe
            key={`${video.url}-${startSeconds}-${autoplay ? 1 : 0}-${playNonce}`}
            src={embedUrl}
            title={video.title || t('common.playVideo')}
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="w-full h-full border-0"
          />
        </div>
        {video.title || metaLine ? (
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            {video.title ? (
              <p dir="auto" className="text-sm font-semibold text-[var(--color-text)]">{video.title}</p>
            ) : null}
            {metaLine ? (
              <p className="text-xs font-mono text-[var(--color-text-muted)]">{metaLine}</p>
            ) : null}
          </div>
        ) : null}
        <p className="text-xs text-[var(--color-text-muted)]">{t('common.videoExternalNote')}</p>
      </div>

      {hasChapters ? (
        <div className="space-y-2">
          {chaptersTitle ? (
            <h3 className="text-sm font-semibold text-[var(--color-text)]">{chaptersTitle}</h3>
          ) : null}
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
            {video.chapters.map((ch) => {
              const isActive = activeTime === ch.time;
              return (
                <li key={ch.time}>
                  <button
                    type="button"
                    onClick={() => handleJump(ch)}
                    aria-pressed={isActive}
                    className={cn(
                      'w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-[var(--radius-control)] border text-start transition-colors duration-150 cursor-pointer',
                      isActive
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary-tint)] text-[var(--color-text)] font-medium'
                        : 'border-[var(--color-border-subtle)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-[var(--color-primary-border-hover)] hover:bg-[var(--color-surface-raised)]'
                    )}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <Play className="w-3.5 h-3.5 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
                      <span className="truncate">{ch.label}</span>
                    </span>
                    <span className="font-mono text-xs text-[var(--color-primary)] shrink-0 ltr-island tabular-nums">
                      {ch.time}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
