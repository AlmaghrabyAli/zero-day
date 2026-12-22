import { useRef } from 'react';
import { cn } from '../../utils/cn.js';

export function SegmentedControl({
  options = [],
  value,
  onChange,
  ariaLabel,
  size = 'default',
  className = '',
}) {
  const buttonsRef = useRef([]);

  const handleKeyDown = (e, idx) => {
    const isRtl = typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
    let nextIdx = null;
    if (e.key === 'ArrowRight') nextIdx = (idx + (isRtl ? -1 : 1) + options.length) % options.length;
    if (e.key === 'ArrowLeft') nextIdx = (idx + (isRtl ? 1 : -1) + options.length) % options.length;
    if (e.key === 'Home') nextIdx = 0;
    if (e.key === 'End') nextIdx = options.length - 1;
    if (nextIdx !== null) {
      e.preventDefault();
      onChange(options[nextIdx].value);
      buttonsRef.current[nextIdx]?.focus();
    }
  };

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn(
        'inline-grid w-full p-1 rounded-[var(--radius-control)] bg-[var(--color-surface-inset)] border border-[var(--color-border)]',
        className
      )}
      style={{ gridTemplateColumns: `repeat(${Math.max(1, options.length)}, minmax(0, 1fr))` }}
    >
      {options.map((opt, idx) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            ref={(el) => {
              buttonsRef.current[idx] = el;
            }}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(opt.value)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={cn(
              'inline-flex items-center justify-center rounded-[6px] font-semibold transition-[background-color,color,box-shadow] duration-150 whitespace-nowrap',
              size === 'sm' ? 'h-9 px-2.5 text-xs' : 'h-10 px-3 text-sm',
              active
                ? 'bg-[var(--color-surface-raised)] text-[var(--color-text)] border border-[var(--color-border)] shadow-sm'
                : 'bg-transparent border border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
