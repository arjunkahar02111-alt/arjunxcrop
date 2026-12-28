import { useRef, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../utils/format';

interface TiltCardProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
  maxTilt?: number;
}

/** Tactile 3D perspective tilt wrapper with dynamic specular glare highlight. */
export function TiltCard({ children, className, maxTilt = 7, ...props }: TiltCardProps) {
  const ref = useRef<HTMLElement | null>(null);

  const handleMove = (e: React.PointerEvent<HTMLElement>) => {
    const el = ref.current;
    if (!el || e.pointerType === 'touch') return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(rect.width, 1);
    const py = (e.clientY - rect.top) / Math.max(rect.height, 1);
    const rotY = (px - 0.5) * maxTilt * 2;
    const rotX = (0.5 - py) * maxTilt * 2;

    el.style.transform = `perspective(900px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateY(-6px)`;
    el.style.setProperty('--glare-x', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--glare-y', `${(py * 100).toFixed(1)}%`);
    el.style.setProperty('--glare-opacity', '1');
  };

  const handleLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px)';
    el.style.setProperty('--glare-opacity', '0');
  };

  return (
    <article
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={cn(
        'tilt-card relative will-change-transform transition-transform duration-200 ease-out',
        className
      )}
      {...props}
    >
      {children}
      <span className="tilt-card-glare pointer-events-none absolute inset-0 rounded-[inherit]" aria-hidden="true" />
    </article>
  );
}
