import { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../utils/cn.js';

export function Accordion({
  title,
  defaultOpen = false,
  open: controlledOpen,
  onToggle,
  children,
  className = '',
}) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isControlled = typeof controlledOpen === 'boolean';
  const isOpen = isControlled ? controlledOpen : internalOpen;
  const contentId = useId();

  const handleToggle = () => {
    const next = !isOpen;
    if (!isControlled) setInternalOpen(next);
    if (onToggle) onToggle(next);
  };

  return (
    <div
      className={cn(
        'rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-inset)] overflow-hidden',
        className
      )}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={contentId}
        onClick={handleToggle}
        className="flex items-center justify-between w-full min-h-12 px-4 py-3 text-start text-sm font-semibold text-[var(--color-text)] hover:bg-[var(--color-surface-raised)] transition-colors duration-150"
      >
        <span>{title}</span>
        <ChevronDown
          className={cn(
            'w-4 h-4 text-[var(--color-text-muted)] shrink-0 transition-transform duration-150',
            isOpen && 'rotate-180'
          )}
          aria-hidden="true"
        />
      </button>
      {isOpen ? (
        <div id={contentId} className="px-4 pb-4 pt-3 border-t border-[var(--color-border-subtle)] bg-[var(--color-surface)]/40">
          {children}
        </div>
      ) : null}
    </div>
  );
}
