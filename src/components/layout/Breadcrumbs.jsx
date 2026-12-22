import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { cn } from '../../utils/cn.js';

export function Breadcrumbs({ items = [], className = '' }) {
  if (!items.length) return null;

  return (
    <nav aria-label="Breadcrumb" className={cn('flex items-center flex-wrap gap-1.5 text-sm', className)}>
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <span key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
            {idx > 0 ? (
              <ChevronRight
                className="w-4 h-4 text-[var(--color-text-muted)] rtl:rotate-180 shrink-0"
                aria-hidden="true"
              />
            ) : null}
            {item.to && !isLast ? (
              <Link
                to={item.to}
                className="text-[var(--color-text-muted)] hover:text-[var(--color-primary)] transition-colors duration-150"
              >
                {item.label}
              </Link>
            ) : (
              <span className="text-[var(--color-text)] font-medium" aria-current={isLast ? 'page' : undefined}>
                {item.label}
              </span>
            )}
          </span>
        );
      })}
    </nav>
  );
}
