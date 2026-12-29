import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../utils/format';

export interface SectionChapter {
  id: string;
  label: string;
}

export function SectionProgressRail({ chapters }: { chapters: SectionChapter[] }) {
  const [activeId, setActiveId] = useState(chapters[0]?.id || '');

  useEffect(() => {
    const updateActive = () => {
      const marker = window.scrollY + window.innerHeight * 0.36;
      let current = chapters[0]?.id || '';
      for (const ch of chapters) {
        const el = document.getElementById(ch.id);
        if (!el) continue;
        const top = el.getBoundingClientRect().top + window.scrollY;
        if (top <= marker) current = ch.id;
      }
      setActiveId(current);
    };
    updateActive();
    window.addEventListener('scroll', updateActive, { passive: true });
    return () => window.removeEventListener('scroll', updateActive);
  }, [chapters]);

  const jumpTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <aside
      aria-label="Page sections"
      className="pointer-events-none fixed top-1/2 right-5 z-[250] hidden -translate-y-1/2 xl:flex xl:flex-col xl:items-end xl:gap-3"
    >
      {chapters.map((ch) => {
        const active = ch.id === activeId;
        return (
          <button
            key={ch.id}
            type="button"
            onClick={() => jumpTo(ch.id)}
            className="pointer-events-auto group flex items-center gap-2.5 focus:outline-none"
          >
            <span
              className={cn(
                'font-mono text-[9.5px] font-semibold tracking-[0.22em] uppercase transition-all duration-200',
                active
                  ? 'translate-x-0 text-red-300 opacity-100'
                  : 'translate-x-1 text-zinc-500 opacity-0 group-hover:translate-x-0 group-hover:text-zinc-200 group-hover:opacity-100'
              )}
            >
              {ch.label}
            </span>
            <span className="relative flex h-3 w-3 items-center justify-center">
              {active && (
                <motion.span
                  layoutId="ax-section-rail-dot"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-full border border-red-400/80 bg-red-500/25 shadow-[0_0_12px_rgba(239,68,68,0.85)]"
                />
              )}
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full transition-colors',
                  active ? 'bg-red-400' : 'bg-white/25 group-hover:bg-white/70'
                )}
              />
            </span>
          </button>
        );
      })}
    </aside>
  );
}
