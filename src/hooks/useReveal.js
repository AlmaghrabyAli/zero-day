import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from './useReducedMotion.js';

/**
 * Lightweight IntersectionObserver hook for calm compositor-only scroll reveals.
 * Returns a [ref, visible] tuple so refs stay cleanly separated from render state.
 */
export function useReveal(threshold = 0.12) {
  const ref = useRef(null);
  const { reducedMotion } = useReducedMotion();
  const canObserve = typeof IntersectionObserver !== 'undefined';
  const [intersected, setIntersected] = useState(false);

  useEffect(() => {
    if (reducedMotion || !canObserve) return undefined;
    const el = ref.current;
    if (!el) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIntersected(true);
          observer.disconnect();
        }
      },
      { threshold, rootMargin: '0px 0px -32px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [reducedMotion, canObserve, threshold]);

  return [ref, reducedMotion || !canObserve || intersected];
}
