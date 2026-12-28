import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, X } from 'lucide-react';
import { PRODUCTS } from '../../data/siteConfig';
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
 * Architectural returning-client nameplate strip designed to harmonize
 * seamlessly with the hero's obsidian-crimson laser & liquid-chrome typography.
 */
export function WelcomeBackBar() {
  const { user, stats, loading } = useAuth();
  const [visit, setVisit] = useState<VisitSnapshot | null>(null);
  const [dismissed, setDismissed] = useState(isWelcomeBannerDismissed);
  const stripRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setVisit(registerSessionVisit());
  }, []);

  const lastProduct = useMemo(() => {
    if (!visit?.lastProductSlug) return null;
    return PRODUCTS.find((p) => p.slug === visit.lastProductSlug) ?? null;
  }, [visit]);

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

  const shortMeta = useMemo(() => {
    if (user) {
      if (activeLicenses > 0) {
        return `${activeLicenses} ${activeLicenses === 1 ? 'license' : 'licenses'}`;
      }
      if (ordersCount > 0) {
        return `${ordersCount} ${ordersCount === 1 ? 'order' : 'orders'}`;
      }
    }
    if (relativeLast) return relativeLast;
    if (visit && visit.visitCount >= 2) return `Visit ${visit.visitCount}`;
    return null;
  }, [user, activeLicenses, ordersCount, relativeLast, visit]);

  return (
    <AnimatePresence>
      {shouldShow && (
        <motion.div
          ref={stripRef}
          onPointerMove={handlePointerMove}
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="ax-nameplate group relative mb-7 inline-flex max-w-full flex-nowrap items-center gap-3 overflow-hidden rounded-xl border border-white/[0.08] bg-[#0c0204]/78 py-2 pr-2 pl-2.5 backdrop-blur-2xl"
        >
          {/* Pointer-following radial crimson sheen */}
          <span className="ax-nameplate-spot pointer-events-none absolute inset-0" aria-hidden="true" />
          {/* Bottom sweeping crimson laser hairline matching hero CORPORATION line */}
          <span className="ax-nameplate-laser pointer-events-none absolute inset-x-0 bottom-0 h-px" aria-hidden="true" />

          {/* Cleanly separated left mark */}
          {user ? (
            <span
              className="brand-badge-orbit relative z-10 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
              aria-hidden="true"
            >
              <span className="brand-badge-inner flex h-full w-full items-center justify-center rounded-[7px] font-display text-[10px] font-bold tracking-wider text-zinc-100">
                {initials}
              </span>
            </span>
          ) : (
            <span className="relative z-10 ml-1 flex h-2 w-2 shrink-0 items-center justify-center" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500/75" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-red-500 shadow-[0_0_10px_#ef4444]" />
            </span>
          )}

          {/* Editorial greeting typography with crisp spacing */}
          <div className="relative z-10 flex min-w-0 items-center gap-2.5">
            <span className="truncate whitespace-nowrap text-[13px] leading-none">
              {user ? (
                <>
                  <span className="font-medium text-zinc-400">Welcome back, </span>
                  <span className="font-display blaze-text-gradient font-bold tracking-tight">
                    {firstName || 'Member'}
                  </span>
                </>
              ) : (
                <>
                  <span className="font-medium text-zinc-400">Welcome back</span>
                  <span className="ml-1.5 font-display blaze-text-gradient font-bold">·</span>
                  <span className="ml-1.5 font-medium text-zinc-200">Glad you returned</span>
                </>
              )}
            </span>

            {shortMeta && (
              <>
                <span className="hidden h-3.5 w-px shrink-0 bg-white/12 sm:inline-block" aria-hidden="true" />
                <span className="hidden shrink-0 font-mono text-[10px] tracking-[0.08em] whitespace-nowrap text-zinc-400 uppercase tabular-nums sm:inline">
                  {shortMeta}
                </span>
              </>
            )}
          </div>

          {/* Crisp right actions */}
          <div className="relative z-10 flex shrink-0 items-center gap-1.5 pl-1">
            {lastProduct && (
              <Link
                to={`/products/${lastProduct.slug}`}
                title={`Resume ${lastProduct.name}`}
                className="hidden max-w-[118px] truncate rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[11px] font-medium whitespace-nowrap text-zinc-300 transition hover:border-red-500/40 hover:text-white xl:inline-flex"
              >
                {lastProduct.name}
              </Link>
            )}

            <Link
              to={user ? '/dashboard' : '/signin'}
              className="group/cta inline-flex shrink-0 items-center gap-1 rounded-lg border border-red-500/35 bg-red-500/12 px-2.5 py-1 font-display text-[11px] font-bold tracking-[0.04em] whitespace-nowrap text-white uppercase transition-all duration-200 hover:border-red-400/75 hover:bg-red-500/24 hover:shadow-[0_0_20px_-8px_rgba(239,68,68,0.85)]"
            >
              <span>{user ? 'Dashboard' : 'Sign In'}</span>
              <ArrowUpRight className="h-3 w-3 text-red-300 transition-transform duration-200 group-hover/cta:translate-x-0.5 group-hover/cta:-translate-y-0.5" />
            </Link>

            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss welcome banner"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-white/[0.07] hover:text-zinc-200"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
