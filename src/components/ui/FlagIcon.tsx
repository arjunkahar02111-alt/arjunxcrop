import type { LanguageConfig } from '../../data/siteConfig';

export function FlagIcon({ flag }: { flag: LanguageConfig['flag'] }) {
  if (flag.type === 'tricolor-v') {
    return (
      <svg viewBox="0 0 24 16" className="h-3.5 w-5 shrink-0 rounded-[3px] ring-1 ring-white/15">
        <rect width="8" height="16" fill={flag.colors[0]} />
        <rect x="8" width="8" height="16" fill={flag.colors[1]} />
        <rect x="16" width="8" height="16" fill={flag.colors[2]} />
      </svg>
    );
  }
  if (flag.type === 'union') {
    return (
      <svg viewBox="0 0 24 16" className="h-3.5 w-5 shrink-0 rounded-[3px] ring-1 ring-white/15">
        <rect width="24" height="16" fill="#012169" />
        <path d="M0 0L24 16M24 0L0 16" stroke="#fff" strokeWidth="3" />
        <path d="M0 0L24 16M24 0L0 16" stroke="#C8102E" strokeWidth="1.5" />
        <path d="M12 0V16M0 8H24" stroke="#fff" strokeWidth="4.5" />
        <path d="M12 0V16M0 8H24" stroke="#C8102E" strokeWidth="2.5" />
      </svg>
    );
  }
  if (flag.type === 'circle') {
    return (
      <svg viewBox="0 0 24 16" className="h-3.5 w-5 shrink-0 rounded-[3px] ring-1 ring-white/15">
        <rect width="24" height="16" fill={flag.colors[0]} />
        <circle cx="11" cy="8" r="4.5" fill={flag.colors[1]} />
      </svg>
    );
  }
  if (flag.type === 'stripe-ar') {
    return (
      <svg viewBox="0 0 24 16" className="h-3.5 w-5 shrink-0 rounded-[3px] ring-1 ring-white/15">
        <rect width="24" height="16" fill={flag.colors[1]} />
        <rect width="6.5" height="16" fill={flag.colors[0]} />
        <circle cx="15" cy="8" r="3.4" fill="#fff" />
        <circle cx="16.2" cy="7.5" r="2.8" fill={flag.colors[1]} />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 16" className="h-3.5 w-5 shrink-0 rounded-[3px] ring-1 ring-white/15">
      <rect width="24" height="5.34" fill={flag.colors[0]} />
      <rect y="5.34" width="24" height="5.34" fill={flag.colors[1]} />
      <rect y="10.67" width="24" height="5.33" fill={flag.colors[2]} />
    </svg>
  );
}
