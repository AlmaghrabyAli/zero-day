import { useRef } from 'react';
import { cn } from '../../utils/cn.js';

export function Tabs({ tabs = [], activeId, onChange, ariaLabel, className = '' }) {
  const buttonsRef = useRef([]);

  const handleKeyDown = (e, idx) => {
    const isRtl = typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
    let nextIdx = null;
    if (e.key === 'ArrowRight') nextIdx = (idx + (isRtl ? -1 : 1) + tabs.length) % tabs.length;
    if (e.key === 'ArrowLeft') nextIdx = (idx + (isRtl ? 1 : -1) + tabs.length) % tabs.length;
    if (e.key === 'Home') nextIdx = 0;
    if (e.key === 'End') nextIdx = tabs.length - 1;
    if (nextIdx !== null) {
      e.preventDefault();
      onChange(tabs[nextIdx].id);
      buttonsRef.current[nextIdx]?.focus();
    }
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'flex items-center gap-1 overflow-x-auto border-b border-[var(--color-border)] no-scrollbar',
        className
      )}
    >
      {tabs.map((tab, idx) => {
        const active = tab.id === activeId;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              buttonsRef.current[idx] = el;
            }}
            id={`tab-${tab.id}`}
            role="tab"
            type="button"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={cn(
              'relative inline-flex items-center gap-2 h-11 px-3 sm:px-4 text-[13px] sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150',
              active
                ? 'text-[var(--color-text)] font-semibold'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
            )}
          >
            {Icon ? (
              <Icon
                className={cn('w-4 h-4 shrink-0', active && 'text-[var(--color-primary)]')}
                aria-hidden="true"
              />
            ) : null}
            <span>{tab.label}</span>
            {active ? (
              <span
                className="absolute bottom-0 inset-x-0 h-[2px] rounded-t-full bg-[var(--color-primary)]"
                aria-hidden="true"
              />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
