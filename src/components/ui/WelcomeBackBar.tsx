import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  dismissWelcomeBanner,
  extractFirstName,
  formatRelativeVisit,
  getMemberInitials,
  isWelcomeBannerDismissed,
  registerSessionVisit,
  type VisitSnapshot,
} from '../../utils/visitTracker';

/**
 * Executive obsidian-crimson returning-client keycard nameplate.
 * Two-line editorial typography pairing micro-tracked uppercase metadata
 * with a liquid-chrome Oxanium name reveal, orbiting monogram, and laser sheen.
 */
export function WelcomeBackBar() {
  const { user, stats, loading } = useAuth();
  const [visit, setVisit] = useState<VisitSnapshot | null>(null);
  const [dismissed, setDismissed] = useState(isWelcomeBannerDismissed);
  const stripRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setVisit(registerSessionVisit());
  }, []);

  const relativeLast = useMemo(
    () => formatRelativeVisit(visit?.previousVisitAt ?? null),
    [visit]
  );

  const shouldShow =
    !loading && !dismissed && visit !== null && (Boolean(user) || visit.isReturningVisitor);

  const handleDismiss = () => {
    dismissWelcomeBanner();
    setDismissed(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = stripRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  const firstName = extractFirstName(user?.name);
  const initials = getMemberInitials(user?.name);
  const activeLicenses = stats?.activeLicenses ?? 0;
  const ordersCount = stats?.ordersCount ?? 0;

  const eyebrowMeta = useMemo(() => {
    if (user) {
      if (activeLicenses > 0) {
        return `${activeLicenses} ${activeLicenses === 1 ? 'Active License' : 'Active Licenses'}`;
      }
      if (ordersCount > 0) {
        return `${ordersCount} ${ordersCount === 1 ? 'Order' : 'Orders'}`;
      }
    }
    if (relativeLast) return `Last seen ${relativeLast}`;
    if (visit && visit.visitCount >= 2) return `Visit #${visit.visitCount}`;
    return null;
  }, [user, activeLicenses, ordersCount, relativeLast, visit]);

  return (
    <AnimatePresence>
      {shouldShow && (
        <motion.div
          ref={stripRef}
          onPointerMove={handlePointerMove}
          initial={{ opacity: 0, y: -12, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.97 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="ax-nameplate group relative mb-7 inline-flex max-w-full flex-nowrap items-center gap-3.5 overflow-hidden rounded-2xl border border-white/[0.11] bg-gradient-to-r from-[#160408]/90 via-[#0d0205]/88 to-[#080103]/90 py-2.5 pr-2.5 pl-3 backdrop-blur-2xl sm:gap-4 sm:py-3 sm:pr-3 sm:pl-3.5"
        >
          {/* Subtle top specular chrome hairline */}
          <span
            className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent"
            aria-hidden="true"
          />
          {/* Pointer-following radial crimson sheen */}
          <span className="ax-nameplate-spot pointer-events-none absolute inset-0" aria-hidden="true" />
          {/* Lazy diagonal glass sheen sweep */}
          <span className="ax-nameplate-sheen pointer-events-none absolute inset-0" aria-hidden="true" />
          {/* Bottom sweeping crimson laser hairline */}
          <span className="ax-nameplate-laser pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px]" aria-hidden="true" />

          {/* Left Monogram / Live Beacon */}
          {user ? (
            <div className="relative z-10 shrink-0">
              <span
                className="brand-badge-orbit inline-flex h-10 w-10 items-center justify-center rounded-xl shadow-[0_6px_22px_-8px_rgba(239,68,68,0.8)]"
                aria-hidden="true"
              >
                <span className="brand-badge-inner flex h-full w-full items-center justify-center rounded-[11px] bg-gradient-to-br from-[#23060c] to-[#0a0103] font-display text-[13px] font-extrabold tracking-[0.06em] text-white">
                  {initials}
                </span>
              </span>
              <span
                className="absolute -right-0.5 -bottom-0.5 flex h-2.5 w-2.5 items-center justify-center rounded-full bg-[#0a0103]"
                aria-hidden="true"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-red-400 shadow-[0_0_8px_#f87171]" />
              </span>
            </div>
          ) : (
            <span
              className="relative z-10 ml-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-red-500/30 bg-red-500/12"
              aria-hidden="true"
            >
              <span className="absolute inline-flex h-2.5 w-2.5 animate-ping rounded-full bg-red-500/70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-red-400 shadow-[0_0_12px_#ef4444]" />
            </span>
          )}

          {/* Crisp Two-Line Editorial Typography */}
          <div className="relative z-10 flex min-w-0 flex-col justify-center gap-0.5 pr-1">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[9.5px] font-semibold tracking-[0.22em] whitespace-nowrap text-zinc-400 uppercase">
                Welcome back
              </span>
              {eyebrowMeta && (
                <>
                  <span className="h-1 w-1 shrink-0 rounded-full bg-red-500/80" aria-hidden="true" />
                  <span className="truncate font-mono text-[9.5px] font-medium tracking-[0.1em] whitespace-nowrap text-red-300/90 uppercase tabular-nums">
                    {eyebrowMeta}
                  </span>
                </>
              )}
            </div>

            <motion.span
              initial={{ opacity: 0, x: -4, filter: 'blur(4px)' }}
              animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
              transition={{ duration: 0.45, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="font-display truncate text-[17px] leading-tight font-extrabold tracking-[-0.015em] whitespace-nowrap sm:text-[18px]"
            >
              {user ? (
                <span className="bg-gradient-to-r from-white via-rose-100 to-red-400 bg-clip-text text-transparent">
                  {firstName || 'Member'}
                </span>
              ) : (
                <span className="bg-gradient-to-r from-white via-rose-100 to-red-400 bg-clip-text text-transparent">
                  ArjunX Member
                </span>
              )}
            </motion.span>
          </div>

          {/* Separated Vertical Divider */}
          <span
            className="relative z-10 hidden h-8 w-px shrink-0 bg-gradient-to-b from-transparent via-white/15 to-transparent sm:inline-block"
            aria-hidden="true"
          />

          {/* Executive Action Button + Dismiss */}
          <div className="relative z-10 flex shrink-0 items-center gap-1.5">
            <Link
              to={user ? '/dashboard' : '/signin'}
              className="btn-shimmer group/cta inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-red-400/45 bg-gradient-to-b from-red-500/28 to-red-700/22 px-3.5 py-2 font-display text-[11px] font-bold tracking-[0.08em] whitespace-nowrap text-white uppercase shadow-[0_8px_24px_-10px_rgba(239,68,68,0.85)] transition-all duration-200 hover:-translate-y-[1px] hover:border-red-300/80 hover:from-red-500/42 hover:to-red-600/32 hover:shadow-[0_12px_28px_-10px_rgba(239,68,68,0.95)]"
            >
              <span>{user ? 'Dashboard' : 'Sign In'}</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-rose-200 transition-transform duration-200 group-hover/cta:translate-x-0.5 group-hover/cta:-translate-y-0.5" />
            </Link>

            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss welcome banner"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-zinc-500 transition hover:bg-white/[0.08] hover:text-zinc-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
