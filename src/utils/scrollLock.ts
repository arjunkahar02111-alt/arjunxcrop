import { useEffect } from 'react';
import type Lenis from 'lenis';

let lenisRef: Lenis | null = null;
let lockCount = 0;
let prevBodyOverflow = '';
let prevHtmlOverflow = '';

/** Registers the active Lenis smooth-scroll instance from AppShell. */
export function setLenisInstance(instance: Lenis | null): void {
  lenisRef = instance;
  if (instance && lockCount > 0) {
    instance.stop();
  }
}

export function lockPageScroll(): void {
  if (typeof document === 'undefined') return;
  if (lockCount === 0) {
    prevBodyOverflow = document.body.style.overflow;
    prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    document.body.classList.add('ax-modal-open');
    lenisRef?.stop();
  }
  lockCount += 1;
}

export function unlockPageScroll(): void {
  if (typeof document === 'undefined' || lockCount <= 0) return;
  lockCount -= 1;
  if (lockCount === 0) {
    document.body.style.overflow = prevBodyOverflow;
    document.documentElement.style.overflow = prevHtmlOverflow;
    document.body.classList.remove('ax-modal-open');
    lenisRef?.start();
  }
}

/**
 * Reference-counted scroll lock hook that freezes Lenis + page scroll
 * while any modal or overlay is open.
 */
export function usePageScrollLock(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    lockPageScroll();
    return () => {
      unlockPageScroll();
    };
  }, [active]);
}
