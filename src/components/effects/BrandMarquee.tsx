import { useRef } from 'react';
import { Link } from 'react-router-dom';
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
 * Clean, zero-repetition 6-column architectural capability bar under the hero.
 * Features hairline dividers, pointer-reactive crimson wash, and subtle hover top rules.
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

  return (
    <div
      ref={barRef}
      onPointerMove={handlePointerMove}
      className="marquee-shell relative z-10 w-full overflow-hidden border-y border-white/[0.07] bg-[#070102]/75 backdrop-blur-xl"
      aria-label="Platform capabilities"
    >
      {/* Subtle hover spotlight & quiet sweeping band sheen */}
      <span className="marquee-spotlight pointer-events-none absolute inset-0" aria-hidden="true" />
      <span className="marquee-band-sweep pointer-events-none absolute inset-0" aria-hidden="true" />

      <div className="relative z-10 mx-auto grid max-w-6xl grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
        {items.map((item, idx) => {
          const cellClass = cn(
            'ax-cap-cell group relative flex h-14 items-center justify-center px-4 text-center font-display text-[11px] font-semibold tracking-[0.16em] text-zinc-400 uppercase transition-colors duration-250 hover:text-white',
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
                className="ax-cap-rule pointer-events-none absolute inset-x-6 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-red-500 to-transparent"
                aria-hidden="true"
              />
              <span className="whitespace-nowrap">{item.label}</span>
            </>
          );

          if (item.action === 'currency') {
            return (
              <button
                key={item.id}
                type="button"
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
                className={cellClass}
              >
                {inner}
              </a>
            );
          }

          return (
            <Link key={item.id} to={item.to || '/products'} className={cellClass}>
              {inner}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
