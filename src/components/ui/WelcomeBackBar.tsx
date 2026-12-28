import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, X } from 'lucide-react';
import { PRODUCTS } from '../../data/siteConfig';
import { useAuth } from '../../context/AuthContext';
import {
  dismissWelcomeBanner,
  extractFirstName,
  formatRelativeVisit,
  isWelcomeBannerDismissed,
  registerSessionVisit,
  type VisitSnapshot,
} from '../../utils/visitTracker';

/**
 * Editorial returning-client nameplate strip designed to blend seamlessly
 * with the hero's obsidian-crimson, liquid-chrome typography.
 */
export function WelcomeBackBar() {
  const { user, stats, loading } = useAuth();
  const [visit, setVisit] = useState<VisitSnapshot | null>(null);
  const [dismissed, setDismissed] = useState(isWelcomeBannerDismissed);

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

  const firstName = extractFirstName(user?.name);
  const initials = firstName ? firstName.slice(0, 2).toUpperCase() : 'AX';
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
          initial={{ opacity: 0, y: -10, filter: 'blur(6px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: -8, filter: 'blur(4px)' }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="ax-welcome-strip group relative mb-6 inline-flex max-w-full flex-nowrap items-center gap-2.5 overflow-hidden rounded-full border border-white/[0.11] bg-[#0e0305]/80 py-1.5 pr-1.5 pl-2 backdrop-blur-2xl"
        >
          {/* Left crimson pulse / monogram badge */}
          <div className="flex min-w-0 items-center gap-2.5">
            {user ? (
              <span className="brand-badge-orbit inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full">
                <span className="brand-badge-inner flex h-full w-full items-center justify-center rounded-full font-display text-[10px] font-bold tracking-wide text-white">
                  {initials}
                </span>
              </span>
            ) : (
              <span className="relative ml-1.5 flex h-2 w-2 shrink-0 items-center justify-center">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500/75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500 shadow-[0_0_10px_#ef4444]" />
              </span>
            )}

            <span className="font-display truncate text-[13px] font-bold tracking-tight whitespace-nowrap text-white">
              {user ? (
                <>
                  <span className="blaze-text-gradient">{firstName || 'Member'}</span>
                  <span className="font-medium text-zinc-300">, welcome back</span>
                </>
              ) : (
                <>
                  <span className="text-white">Good to see you</span>{' '}
                  <span className="blaze-text-gradient">again</span>
                </>
              )}
            </span>

            {shortMeta && (
              <>
                <span className="hidden h-3 w-px shrink-0 bg-white/15 sm:inline-block" aria-hidden="true" />
                <span className="hidden shrink-0 font-mono text-[10px] tracking-[0.06em] whitespace-nowrap text-zinc-400 tabular-nums sm:inline">
                  {shortMeta}
                </span>
              </>
            )}
          </div>

          {/* Crisp compact action chips */}
          <div className="flex shrink-0 items-center gap-1.5">
            {lastProduct && (
              <Link
                to={`/products/${lastProduct.slug}`}
                title={`Resume ${lastProduct.name}`}
                className="hidden max-w-[120px] truncate rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium whitespace-nowrap text-zinc-200 transition hover:border-red-500/45 hover:text-white xl:inline-flex"
              >
                {lastProduct.name}
              </Link>
            )}

            <Link
              to={user ? '/dashboard' : '/signin'}
              className="group/cta inline-flex shrink-0 items-center gap-1 rounded-full border border-red-500/40 bg-red-500/14 px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap text-white transition hover:border-red-400/75 hover:bg-red-500/26"
            >
              {user ? 'Dashboard' : 'Sign In'}
              <ArrowUpRight className="h-3 w-3 text-red-300 transition-transform duration-200 group-hover/cta:translate-x-0.5 group-hover/cta:-translate-y-0.5" />
            </Link>

            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss welcome banner"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-zinc-500 transition hover:bg-white/[0.08] hover:text-zinc-200"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
