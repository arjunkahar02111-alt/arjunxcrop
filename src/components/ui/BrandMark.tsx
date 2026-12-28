import { SITE_CONFIG } from '../../data/siteConfig';

interface BrandMarkProps {
  compact?: boolean;
  showText?: boolean;
  size?: 'sm' | 'md';
}

export function BrandMark({ compact = false, showText = true, size = 'md' }: BrandMarkProps) {
  const dim = size === 'sm' ? 'h-7 w-7' : 'h-8 w-8';

  return (
    <span className="group inline-flex items-center gap-2 select-none sm:gap-2.5">
      {/* Orbiting crimson rim badge with periodic diagonal glint sweep */}
      <span
        className={`brand-badge-orbit relative inline-flex ${dim} shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 group-hover:shadow-[0_0_24px_-4px_rgba(239,68,68,0.85)]`}
      >
        <span className="brand-badge-inner relative flex h-full w-full items-center justify-center overflow-hidden rounded-[11px]">
          <svg viewBox="0 0 48 48" className="h-[18px] w-[18px]" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="axm-a" x1="6" y1="8" x2="26" y2="40" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="65%" stopColor="#e4e4e7" />
                <stop offset="100%" stopColor="#a1a1aa" />
              </linearGradient>
              <linearGradient id="axm-x" x1="22" y1="8" x2="42" y2="40" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#fecaca" />
                <stop offset="48%" stopColor="#ef4444" />
                <stop offset="100%" stopColor="#b91c1c" />
              </linearGradient>
            </defs>
            <g className="brand-emblem-animated">
              <path d="M6 39L15.8 9H21L25.5 23H20.4L18.2 15.8L11.5 39H6Z" fill="url(#axm-a)" />
              <path d="M11.6 29H22.2L20.8 33.4H10.2L11.6 29Z" fill="#ef4444" />
              <path
                d="M24 9H29.6L33.2 18.2L36.8 9H42.2L36 23.6L42.6 39H37L33.2 29L29.2 39H23.6L30.4 23.6L24 9Z"
                fill="url(#axm-x)"
              />
            </g>
          </svg>
        </span>
      </span>

      {showText && (
        <span
          className={
            compact
              ? 'font-display text-sm font-bold tracking-wide whitespace-nowrap text-white'
              : 'text-[13.5px] font-bold tracking-tight whitespace-nowrap text-white sm:text-[15px]'
          }
        >
          <span className="transition-colors duration-300 group-hover:text-zinc-100">
            {SITE_CONFIG.brandFirst}
          </span>
          <span className="brand-wordmark-glow">{SITE_CONFIG.brandAccent}</span>
        </span>
      )}
    </span>
  );
}
