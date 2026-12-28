import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { Globe2, Headset, Lock, SearchCheck, ShieldCheck, Zap } from 'lucide-react';
import { SITE_CONFIG } from '../../data/siteConfig';
import { useStore } from '../../context/StoreContext';

interface MarqueeItem {
  id: string;
  label: string;
  meta: string;
  icon: typeof ShieldCheck;
  to?: string;
  href?: string;
  action?: 'currency';
  liveDot?: boolean;
}

/**
 * Architectural interactive horizontal marquee band featuring laser edge rails,
 * pointer-reactive crimson sheen, and clickable obsidian glass highlight nodes.
 */
export function BrandMarquee() {
  const { openPrefs, fxLive, discordInfo } = useStore();
  const barRef = useRef<HTMLDivElement>(null);

  const items: MarqueeItem[] = [
    {
      id: 'guarantee',
      label: 'On-Time Guarantee',
      meta: '100% Refund',
      icon: ShieldCheck,
      to: '/terms#sec-05',
    },
    {
      id: 'instant',
      label: 'Instant Delivery',
      meta: 'Dashboard Keys',
      icon: Zap,
      to: '/products',
    },
    {
      id: 'fx',
      label: 'Live FX Rates',
      meta: fxLive ? '10 Live' : '10 Currencies',
      icon: Globe2,
      action: 'currency',
      liveDot: fxLive,
    },
    {
      id: 'discord',
      label: 'Direct Discord',
      meta:
        discordInfo?.onlineCount != null
          ? `${discordInfo.onlineCount} Online`
          : 'Support Desk',
      icon: Headset,
      href: discordInfo?.inviteUrl || SITE_CONFIG.discordInvite,
      liveDot: discordInfo?.onlineCount != null,
    },
    {
      id: 'security',
      label: 'Encrypted Checkout',
      meta: 'Verified Totals',
      icon: Lock,
      to: '/privacy',
    },
    {
      id: 'osint',
      label: 'OSINT Division',
      meta: 'Authorized',
      icon: SearchCheck,
      to: '/osint',
    },
  ];

  const track = [...items, ...items, ...items];

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = barRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  const renderInner = (item: MarqueeItem) => {
    const Icon = item.icon;
    return (
      <>
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-red-500/25 bg-red-500/10 text-red-400 transition-all duration-300 group-hover/chip:scale-105 group-hover/chip:border-red-400/60 group-hover/chip:bg-red-500/20 group-hover/chip:text-red-300 group-hover/chip:shadow-[0_0_16px_-4px_rgba(239,68,68,0.85)]">
          <Icon className="h-3.5 w-3.5" />
        </span>

        <span className="font-display text-[12.5px] font-bold tracking-[0.04em] whitespace-nowrap text-zinc-100 transition-colors duration-200 group-hover/chip:text-white">
          {item.label}
        </span>

        <span className="h-3 w-px bg-white/12" aria-hidden="true" />

        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium tracking-[0.08em] whitespace-nowrap text-zinc-400 uppercase tabular-nums transition-colors duration-200 group-hover/chip:text-red-200/90">
          {item.liveDot && (
            <span className="relative flex h-1.5 w-1.5 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500/80" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-red-500" />
            </span>
          )}
          {item.meta}
        </span>
      </>
    );
  };

  const chipClass =
    'marquee-chip group/chip relative inline-flex shrink-0 items-center gap-2.5 overflow-hidden rounded-full border border-white/[0.08] bg-white/[0.028] py-1.5 pr-3.5 pl-1.5 backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-red-500/45 hover:bg-red-500/[0.09] hover:shadow-[0_10px_28px_-14px_rgba(239,68,68,0.65)]';

  return (
    <div
      ref={barRef}
      onPointerMove={handlePointerMove}
      className="marquee-shell marquee-ribbon relative z-10 w-full overflow-hidden border-y border-white/[0.07] bg-gradient-to-r from-[#060102]/90 via-[#120306]/82 to-[#060102]/90 py-4 backdrop-blur-xl"
      aria-label="Store highlights"
    >
      {/* Opposing subtle crimson laser rails */}
      <span className="marquee-laser-top pointer-events-none absolute inset-x-0 top-0 h-px" aria-hidden="true" />
      <span className="marquee-laser-bottom pointer-events-none absolute inset-x-0 bottom-0 h-px" aria-hidden="true" />

      {/* Pointer-following subtle spotlight wash */}
      <span className="marquee-spotlight pointer-events-none absolute inset-0" aria-hidden="true" />

      <div className="marquee-ribbon-track relative z-10 flex w-max items-center gap-3.5 pr-3.5">
        {track.map((item, idx) => {
          const key = `${idx}-${item.id}`;
          return (
            <div key={key} className="inline-flex shrink-0 items-center gap-3.5">
              {item.action === 'currency' ? (
                <button
                  type="button"
                  onClick={() => openPrefs('currency')}
                  className={chipClass}
                >
                  {renderInner(item)}
                </button>
              ) : item.href ? (
                <a
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  className={chipClass}
                >
                  {renderInner(item)}
                </a>
              ) : (
                <Link to={item.to || '/products'} className={chipClass}>
                  {renderInner(item)}
                </Link>
              )}

              <span
                className="marquee-gem h-1.5 w-1.5 shrink-0 rotate-45 bg-red-500/80 shadow-[0_0_10px_rgba(239,68,68,0.85)]"
                aria-hidden="true"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
