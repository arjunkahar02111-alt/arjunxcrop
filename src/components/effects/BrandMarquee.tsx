import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { SITE_CONFIG } from '../../data/siteConfig';
import { useStore } from '../../context/StoreContext';

interface MarqueeItem {
  id: string;
  label: string;
  to?: string;
  href?: string;
  action?: 'currency';
}

/**
 * Minimal, restrained editorial marquee strip with generous breathing room,
 * clean Oxanium typography, subtle glass sweep, and smooth hover underlines.
 */
export function BrandMarquee() {
  const { openPrefs, discordInfo } = useStore();
  const barRef = useRef<HTMLDivElement>(null);

  const items: MarqueeItem[] = [
    { id: 'guarantee', label: 'On-Time Guarantee', to: '/terms#sec-05' },
    { id: 'delivery', label: 'Instant Key Delivery', to: '/products' },
    { id: 'fx', label: 'Live FX Pricing', action: 'currency' },
    { id: 'discord', label: 'Direct Discord Support', href: discordInfo?.inviteUrl || SITE_CONFIG.discordInvite },
    { id: 'checkout', label: 'Encrypted Checkout', to: '/privacy' },
    { id: 'osint', label: 'OSINT Research', to: '/osint' },
  ];

  const track = [...items, ...items, ...items];

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = barRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  const linkClass =
    'marquee-editorial-link relative whitespace-nowrap font-display text-[12px] font-semibold tracking-[0.26em] text-zinc-400 uppercase transition-colors duration-300 hover:text-white sm:text-[13px]';

  return (
    <div
      ref={barRef}
      onPointerMove={handlePointerMove}
      className="marquee-shell marquee-ribbon relative z-10 w-full overflow-hidden border-y border-white/[0.06] bg-[#080102]/70 py-5 backdrop-blur-xl"
      aria-label="Store highlights"
    >
      {/* Quiet crimson-silver ambient sheen on hover */}
      <span className="marquee-spotlight pointer-events-none absolute inset-0" aria-hidden="true" />
      <span className="marquee-band-sweep pointer-events-none absolute inset-0" aria-hidden="true" />

      <div className="marquee-ribbon-track relative z-10 flex w-max items-center gap-12 pr-12">
        {track.map((item, idx) => (
          <div key={`${idx}-${item.id}`} className="inline-flex shrink-0 items-center gap-12">
            {item.action === 'currency' ? (
              <button type="button" onClick={() => openPrefs('currency')} className={linkClass}>
                {item.label}
              </button>
            ) : item.href ? (
              <a href={item.href} target="_blank" rel="noreferrer" className={linkClass}>
                {item.label}
              </a>
            ) : (
              <Link to={item.to || '/products'} className={linkClass}>
                {item.label}
              </Link>
            )}

            <span
              className="h-3.5 w-px rotate-[24deg] bg-gradient-to-b from-transparent via-red-500/55 to-transparent"
              aria-hidden="true"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
