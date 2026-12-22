import { useEffect, useId, useRef, useState } from 'react';
import { cn } from '../../utils/cn.js';

export function Tooltip({ content, children, className = '' }) {
  const [open, setOpen] = useState(false);
  const timerRef = useRef(null);
  const id = useId();

  const show = () => {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setOpen(true), 150);
  };

  const hide = () => {
    clearTimeout(timerRef.current);
    setOpen(false);
  };

  useEffect(() => () => clearTimeout(timerRef.current), []);

  return (
    <span
      className={cn('relative inline-flex', className)}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
      aria-describedby={open ? id : undefined}
    >
      {children}
      {open ? (
        <span
          id={id}
          role="tooltip"
          className="absolute bottom-full mb-2 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 z-50 max-w-[240px] w-max px-2.5 py-1.5 rounded-[var(--radius-control)] text-xs leading-4 bg-[var(--color-tooltip-bg)] text-[var(--color-tooltip-text)] border border-[var(--color-tooltip-border)] shadow-[var(--shadow-overlay)] pointer-events-none"
        >
          {content}
        </span>
      ) : null}
    </span>
  );
}
