import { cn } from '../../utils/cn.js';

export function PageHeader({ title, subtitle, badges, actions, className = '' }) {
  return (
    <header
      className={cn(
        'flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 mb-6 sm:mb-8 border-b border-[var(--color-border-subtle)]',
        className
      )}
    >
      <div className="space-y-2.5 min-w-0">
        {badges ? <div className="flex flex-wrap items-center gap-2">{badges}</div> : null}
        <h1 className="text-h1 text-[var(--color-text)]">{title}</h1>
        {subtitle ? (
          <p className="text-[0.95rem] sm:text-base text-[var(--color-text-muted)] max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex items-center gap-2 shrink-0">{actions}</div> : null}
    </header>
  );
}
