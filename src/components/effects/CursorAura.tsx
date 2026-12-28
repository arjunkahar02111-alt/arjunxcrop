import { useEffect, useRef } from 'react';

/** Soft non-blocking ambient crimson light that gently trails the desktop cursor. */
export function CursorAura() {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    if (!finePointer) return;

    let targetX = window.innerWidth * 0.5;
    let targetY = window.innerHeight * 0.35;
    let currX = targetX;
    let currY = targetY;
    let rafId = 0;

    const onMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
    };

    const tick = () => {
      currX += (targetX - currX) * 0.1;
      currY += (targetY - currY) * 0.1;
      el.style.transform = `translate3d(${currX - 240}px, ${currY - 240}px, 0)`;
      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-0 hidden h-[480px] w-[480px] rounded-full opacity-55 will-change-transform md:block"
      style={{
        background:
          'radial-gradient(circle, rgba(239, 68, 68, 0.13) 0%, rgba(185, 28, 28, 0.05) 38%, transparent 70%)',
      }}
    />
  );
}
