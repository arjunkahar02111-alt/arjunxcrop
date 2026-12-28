import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, History, KeyRound, Sparkles, X } from 'lucide-react';
import { PRODUCTS } from '../../data/siteConfig';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  dismissWelcomeBanner,
  extractFirstName,
  formatRelativeVisit,
  getDayGreeting,
  hasShownWelcomeToastThisSession,
  isWelcomeBannerDismissed,
  markWelcomeToastShown,
  registerSessionVisit,
  type VisitSnapshot,
} from '../../utils/visitTracker';

/**
 * Personalized, non-generic returning-client & returning-visitor welcome bar.
 * - First-time guest: renders nothing (keeps the hero spotless).
 * - Returning guest (visitCount >= 2): warm restrained glass greeting + last viewed resume link.
 * - Signed-in client: personal name greeting + real license/order context + Dashboard jump.
 */
export function WelcomeBackBar() {
  const { user, stats, loading } = useAuth();
  const { showToast } = useToast();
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

  // Fire a single subtle welcome-back toast per session for returning visitors or signed-in clients.
  useEffect(() => {
    if (loading || !visit) return;
    if (hasShownWelcomeToastThisSession()) return;

    if (user) {
      const first = extractFirstName(user.name);
      const isReturning = visit.isReturningVisitor || (stats?.ordersCount ?? 0) > 0;
      showToast({
        title: first ? `Welcome back, ${first}` : 'Welcome back',
        description: isReturning
          ? 'Thanks for visiting again — your workspace is ready.'
          : 'You are signed in and ready to explore.',
        variant: 'info',
        durationMs: 4400,
      });
      markWelcomeToastShown();
      return;
    }

    if (visit.isReturningVisitor) {
      showToast({
        title: 'Thanks for visiting again',
        description: lastProduct
          ? `Pick up where you left off with ${lastProduct.name}.`
          : 'Welcome back to ArjunXCorporation.',
        variant: 'info',
        durationMs: 4200,
      });
      markWelcomeToastShown();
    }
  }, [loading, visit, user, stats, lastProduct, showToast]);

  const shouldShow =
    !loading && !dismissed && visit !== null && (Boolean(user) || visit.isReturningVisitor);

  const handleDismiss = () => {
    dismissWelcomeBanner();
    setDismissed(true);
  };

  const firstName = extractFirstName(user?.name);
  const activeLicenses = stats?.activeLicenses ?? 0;
  const ordersCount = stats?.ordersCount ?? 0;

  return (
    <AnimatePresence>
      {shouldShow && (
        <motion.div
          initial={{ opacity: 0, y: 14, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.97 }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="ax-welcome-card relative mb-6 w-full max-w-lg overflow-hidden rounded-2xl p-[1px]"
        >
          <div className="relative flex flex-col gap-3 rounded-[15px] bg-[#0e0406]/88 px-4 py-3.5 backdrop-blur-xl sm:px-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-red-500/18 text-red-400">
                    {user ? <KeyRound className="h-3 w-3" /> : <Sparkles className="h-3 w-3" />}
                  </span>
                  <p className="font-display text-sm font-bold tracking-tight text-white">
                    {user
                      ? `${getDayGreeting()}, ${firstName || 'welcome back'}.`
                      : 'Welcome back.'}
                  </p>
                  {visit.visitCount >= 2 && (
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] font-medium text-zinc-400 tabular-nums">
                      Visit #{visit.visitCount}
                    </span>
                  )}
                </div>

                <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                  {user ? (
                    <>
                      Thanks for coming back
                      {activeLicenses > 0
                        ? ` · ${activeLicenses} active ${activeLicenses === 1 ? 'license' : 'licenses'} ready`
                        : ordersCount > 0
                          ? ` · ${ordersCount} ${ordersCount === 1 ? 'order' : 'orders'} in your account`
                          : relativeLast
                            ? ` · last seen ${relativeLast}`
                            : ' · your account is ready'}
                    </>
                  ) : (
                    <>
                      Thanks for visiting again
                      {relativeLast ? ` · last here ${relativeLast}` : ''}.
                    </>
                  )}
                </p>
              </div>

              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Dismiss welcome message"
                className="shrink-0 rounded-lg p-1 text-zinc-500 transition hover:bg-white/[0.07] hover:text-zinc-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {user ? (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-1.5 rounded-full border border-red-500/35 bg-red-500/14 px-3 py-1 text-[11px] font-semibold text-white transition hover:border-red-400/60 hover:bg-red-500/24"
                >
                  Open Dashboard
                  <ArrowRight className="h-3 w-3" />
                </Link>
              ) : (
                <Link
                  to="/signin"
                  className="inline-flex items-center gap-1.5 rounded-full border border-red-500/35 bg-red-500/14 px-3 py-1 text-[11px] font-semibold text-white transition hover:border-red-400/60 hover:bg-red-500/24"
                >
                  Sign In
                  <ArrowRight className="h-3 w-3" />
                </Link>
              )}

              {lastProduct && (
                <Link
                  to={`/products/${lastProduct.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-medium text-zinc-200 transition hover:border-white/25 hover:text-white"
                >
                  <History className="h-3 w-3 text-red-400" />
                  Resume {lastProduct.name}
                </Link>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
