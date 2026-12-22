import { useRef } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';
import { cn } from '../../utils/cn.js';

/**
 * Precision architectural card with zero-rerender cursor-tracking specular
 * surface sheen, illuminated hairline border rim, and subtle damped 3D micro-tilt.
 * Respects reduced motion and touch pointers automatically.
 */
export function SpotlightCard({
  children,
  className = '',
  tilt = true,
  as: Component = 'div',
  onPointerMove,
  onPointerLeave,
  ...props
}) {
  const ref = useRef(null);
  const { reducedMotion } = useReducedMotion();

  const handleMove = (e) => {
    onPointerMove?.(e);
    const el = ref.current;
    if (!el || reducedMotion) return;
    if (e.pointerType === 'touch') return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    el.style.setProperty('--mx', `${x}px`);
    el.style.setProperty('--my', `${y}px`);
    if (tilt) {
      const px = x / rect.width - 0.5;
      const py = y / rect.height - 0.5;
      el.style.transform = `perspective(900px) rotateX(${-(py * 3.5)}deg) rotateY(${px * 3.5}deg) translateY(-2px)`;
    }
  };

  const handleLeave = (e) => {
    onPointerLeave?.(e);
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--mx', `-999px`);
    el.style.setProperty('--my', `-999px`);
    if (tilt) {
      el.style.transform = '';
    }
  };

  return (
    <Component
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={cn(
        'zd-spotlight-card relative rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6 overflow-hidden',
        className
      )}
      {...props}
    >
      <div className="relative z-10 h-full flex flex-col">{children}</div>
    </Component>
  );
}
