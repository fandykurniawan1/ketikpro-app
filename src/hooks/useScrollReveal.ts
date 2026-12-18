import { useEffect, useRef, useState } from 'react';

/**
 * Menghitung jeda animasi bertahap (stagger) yang halus dalam milidetik.
 */
export function computeStaggerDelayMs(index: number, stepMs = 45, maxModulo = 6): number {
  const safeIdx = Math.max(0, Math.floor(index));
  return (safeIdx % maxModulo) * stepMs;
}

/**
 * Hook Scroll-Reveal berbasis IntersectionObserver (once: true).
 * Elemen muncul lembut sekali saat masuk ke viewport tanpa berkedip ulang saat scroll bolak-balik.
 */
export function useScrollReveal<T extends HTMLElement = HTMLDivElement>(options?: {
  threshold?: number;
  rootMargin?: string;
  initiallyVisible?: boolean;
}) {
  const { threshold = 0.08, rootMargin = '40px 0px', initiallyVisible = false } = options ?? {};
  const ref = useRef<T | null>(null);
  const [isVisible, setIsVisible] = useState<boolean>(() => {
    if (initiallyVisible) return true;
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      return true;
    }
    return false;
  });

  useEffect(() => {
    if (isVisible) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.intersectionRatio > 0) {
            setIsVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [isVisible, threshold, rootMargin]);

  return { ref, isVisible };
}
