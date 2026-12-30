import { type RefObject, useEffect, useState } from 'react';

import { useReducedMotion as usePrefersReducedMotion } from './preferences';
export { usePrefersReducedMotion };

export function useInViewOnce(
  ref: RefObject<Element | null>,
  threshold = 0.18,
): boolean {
  const reducedMotion = usePrefersReducedMotion();
  const [visible, setVisible] = useState(reducedMotion);

  useEffect(() => {
    if (reducedMotion) {
      setVisible(true);
      return;
    }

    const el = ref.current;
    if (!el || visible) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, threshold, reducedMotion, visible]);

  return visible;
}
