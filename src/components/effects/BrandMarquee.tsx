import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { SITE_CONFIG } from '../../data/siteConfig';
import { useStore } from '../../context/StoreContext';
import { cn } from '../../utils/format';

interface CapabilityItem {
  id: string;
  label: string;
  to?: string;
  href?: string;
  action?: 'currency';
}

/**
 * Static 6-column architectural capability bar with zero repetition,
 * opposing crimson border laser pulses, sequential ambient shimmer wave,
 * and pointer-tracking radial spotlight glow.
 */
export function BrandMarquee() {
  const { openPrefs, discordInfo } = useStore();
  const barRef = useRef<HTMLDivElement>(null);

  const items: CapabilityItem[] = [
    { id: 'guarantee', label: 'On-Time Guarantee', to: '/terms#sec-05' },
    { id: 'delivery', label: 'Instant Delivery', to: '/products' },
    { id: 'fx', label: 'Live FX Rates', action: 'currency' },
    {
      id: 'discord',
      label: 'Discord Support',
      href: discordInfo?.inviteUrl || SITE_CONFIG.discordInvite,
    },
    { id: 'checkout', label: 'Encrypted Checkout', to: '/privacy' },
    { id: 'osint', label: 'OSINT Research', to: '/osint' },
  ];

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = barRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  const handleCellSpot = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--cx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--cy', `${e.clientY - rect.top}px`);
  };

  return (
    <div
      ref={barRef}
      onPointerMove={handlePointerMove}
      className="marquee-shell relative z-10 w-full overflow-hidden border-y border-white/[0.08] bg-[#070102]/82 backdrop-blur-xl"
      aria-label="Platform capabilities"
    >
      {/* Opposing animated crimson laser rails along top & bottom edges */}
      <span className="ax-rail-top pointer-events-none absolute inset-x-0 top-0 h-[1.5px]" aria-hidden="true" />
      <span className="ax-rail-bottom pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px]" aria-hidden="true" />

      {/* Pointer-tracking ambient crimson wash + slow glass band sweep */}
      <span className="marquee-spotlight pointer-events-none absolute inset-0" aria-hidden="true" />
      <span className="marquee-band-sweep pointer-events-none absolute inset-0" aria-hidden="true" />

      <div className="relative z-10 mx-auto grid max-w-6xl grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
        {items.map((item, idx) => {
          const cellClass = cn(
            'ax-cap-cell group relative flex h-16 items-center justify-center overflow-hidden px-4 text-center font-display text-[11px] font-semibold tracking-[0.16em] text-zinc-400 uppercase transition-colors duration-300 hover:text-white',
            idx % 2 === 1 && 'border-l border-white/[0.06]',
            idx >= 2 && 'border-t border-white/[0.06]',
            idx === 2 && 'sm:border-l sm:border-t-0',
            idx === 3 && 'sm:border-l-0 lg:border-l',
            idx === 4 && 'sm:border-l',
            idx >= 3 && 'lg:border-t-0'
          );

          const inner = (
            <>
              <span
                className="ax-cap-rule pointer-events-none absolute inset-x-4 top-0 z-20 h-[2px] bg-gradient-to-r from-transparent via-red-400 to-transparent shadow-[0_0_12px_rgba(239,68,68,0.9)]"
                aria-hidden="true"
              />
              <motion.span
                initial={{ opacity: 0.85, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{ duration: 0.36, delay: idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-10 inline-flex flex-col items-center gap-1.5"
              >
                <span
                  className="ax-cap-label whitespace-nowrap"
                  style={{ animationDelay: `${idx * 0.65}s` }}
                >
                  {item.label}
                </span>
                <span
                  className="h-1 w-1 rounded-full bg-red-500/0 shadow-[0_0_10px_rgba(239,68,68,0)] transition-all duration-300 group-hover:scale-125 group-hover:bg-red-400 group-hover:shadow-[0_0_10px_rgba(239,68,68,0.95)]"
                  aria-hidden="true"
                />
              </motion.span>
            </>
          );

          if (item.action === 'currency') {
            return (
              <button
                key={item.id}
                type="button"
                onPointerMove={handleCellSpot}
                onClick={() => openPrefs('currency')}
                className={cellClass}
              >
                {inner}
              </button>
            );
          }

          if (item.href) {
            return (
              <a
                key={item.id}
                href={item.href}
                target="_blank"
                rel="noreferrer"
                onPointerMove={handleCellSpot}
                className={cellClass}
              >
                {inner}
              </a>
            );
          }

          return (
            <Link
              key={item.id}
              to={item.to || '/products'}
              onPointerMove={handleCellSpot}
              className={cellClass}
            >
              {inner}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
