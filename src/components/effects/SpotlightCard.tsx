import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '../../utils/format';

interface SpotlightCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function SpotlightCard({ children, className, onPointerMove, ...props }: SpotlightCardProps) {
  return (
    <div
      className={cn('glare-hover highlight-glass rounded-2xl', className)}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
        e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
        onPointerMove?.(e);
      }}
      {...props}
    >
      {children}
    </div>
  );
}
