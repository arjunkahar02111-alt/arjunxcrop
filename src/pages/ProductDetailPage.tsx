import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  Expand,
  Headset,
  Lock,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Star,
  Zap,
} from 'lucide-react';
import { PRODUCTS, SITE_CONFIG } from '../data/siteConfig';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { AnimatedPrice } from '../components/effects/AnimatedPrice';
import { SpotlightCard } from '../components/effects/SpotlightCard';
import { CheckoutModal } from '../components/layout/CheckoutModal';
import { recordProductView } from '../utils/visitTracker';
import { cn } from '../utils/format';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { format, addToCart, setLightboxImage, t } = useStore();
  const { showToast } = useToast();

  const product = PRODUCTS.find((p) => p.slug === slug);
  const [selectedPlanId, setSelectedPlanId] = useState(
    product?.plans[2]?.id ?? product?.plans[0]?.id ?? '7d'
  );
  const [activeTab, setActiveTab] = useState<'overview' | 'highlights' | 'feedback'>('overview');
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  useEffect(() => {
    if (product) {
      document.title = `${product.name} — ${SITE_CONFIG.brandFull}`;
      recordProductView(product.slug);
      setSelectedPlanId(product.plans[2]?.id ?? product.plans[0].id);
      setActiveTab('overview');
    }
  }, [product]);

  if (!product) {
    return (
      <section className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-5 pt-28 text-center">
        <h1 className="font-display text-3xl font-bold text-white">Product Not Found</h1>
        <p className="mt-2 text-sm text-zinc-400">The requested release could not be located in the catalog.</p>
        <Link to="/products" className="btn-crimson mt-6 rounded-full px-6 py-2.5 text-sm font-semibold text-white">
          Back to Catalog
        </Link>
      </section>
    );
  }

  const selectedPlan = product.plans.find((pl) => pl.id === selectedPlanId) ?? product.plans[0];

  const handleAddToCart = () => {
    addToCart({
      productSlug: product.slug,
      productName: product.name,
      image: product.image,
      planId: selectedPlan.id,
      planLabel: selectedPlan.label,
      unitPriceInr: selectedPlan.priceInr,
    });
    showToast({
      title: 'Added to cart',
      description: `${product.name} · ${selectedPlan.label} (${format(selectedPlan.priceInr)})`,
      variant: 'success',
    });
  };

  return (
    <section className="mx-auto max-w-6xl px-5 pt-28 pb-20 sm:px-8 sm:pt-32">
      {/* Catalog back-link */}
      <button
        type="button"
        onClick={() => navigate('/products')}
        className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-1.5 text-xs font-semibold text-zinc-300 transition hover:border-red-500/40 hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Catalog
      </button>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left 7/12 column */}
        <div className="space-y-6 lg:col-span-7">
          {/* Zoomable preview image */}
          <button
            type="button"
            onClick={() => setLightboxImage({ src: product.image, alt: product.name })}
            className="group relative block aspect-video w-full overflow-hidden rounded-3xl border border-white/10 bg-black text-left shadow-[0_24px_60px_-24px_rgba(0,0,0,0.9)]"
            aria-label={`Zoom ${product.name} artwork`}
          >
            <img
              src={product.image}
              alt={product.name}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <span className="absolute right-4 bottom-4 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/60 px-3 py-1.5 text-xs font-semibold text-white opacity-90 backdrop-blur-md transition group-hover:bg-red-500/80">
              <Expand className="h-3.5 w-3.5" />
              Preview
            </span>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/80 to-transparent" />
            <div className="absolute bottom-4 left-5">
              <span className="text-[11px] font-bold tracking-[0.2em] text-red-400 uppercase">
                {product.shortTag}
              </span>
              <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
                {product.name}
              </h1>
            </div>
          </button>

          {/* Rating + Sold metric cards */}
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-2xl border border-amber-500/25 bg-gradient-to-br from-amber-500/14 via-amber-500/6 to-transparent p-5">
              <p className="text-xs font-semibold tracking-wider text-amber-300/90 uppercase">Rating</p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-white">{product.rating.toFixed(1)}</span>
                <span className="text-sm text-zinc-400">/ 5</span>
              </div>
              <p className="mt-1 inline-flex items-center gap-1 text-xs text-amber-300/80">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                {product.reviewsCount} reviews
              </p>
            </div>

            <div className="blaze-glass rounded-2xl p-5">
              <p className="text-xs font-semibold tracking-wider text-zinc-400 uppercase">Sold</p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-white">{product.soldCount}</span>
                <span className="text-sm text-zinc-400">orders</span>
              </div>
              <p className="mt-1 inline-flex items-center gap-1 text-xs text-emerald-400">
                <ShoppingBag className="h-3 w-3" />
                Verified fulfillment
              </p>
            </div>
          </div>

          {/* Tabbed details panel */}
          <SpotlightCard className="p-6">
            <div className="flex items-center gap-6 border-b border-white/[0.08]">
              {(['overview', 'highlights', 'feedback'] as const).map((tab) => {
                const active = activeTab === tab;
                const label =
                  tab === 'overview' ? 'Overview' : tab === 'highlights' ? 'Highlights' : 'Community Feedback';
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={cn(
                      'relative pb-3 text-sm font-semibold transition-colors',
                      active ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
                    )}
                  >
                    {label}
                    {active && (
                      <motion.span
                        layoutId="detail-tab-underline"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-x-0 bottom-[-1px] h-[2px] bg-red-500 shadow-[0_0_12px_#ef4444]"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="pt-5">
              {activeTab === 'overview' && (
                <div className="space-y-4">
                  <p className="text-sm leading-relaxed text-zinc-300">{product.description}</p>
                  <ul className="space-y-2.5 pt-2">
                    {product.highlights.slice(0, 3).map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-sm text-zinc-300">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-500/15 text-red-400">
                          <Check className="h-3 w-3" />
                        </span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {activeTab === 'highlights' && (
                <ul className="space-y-3">
                  {product.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3.5 text-sm text-zinc-200"
                    >
                      <Zap className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                      {item}
                    </li>
                  ))}
                </ul>
              )}

              {activeTab === 'feedback' && (
                <div className="space-y-5">
                  {/* Star breakdown */}
                  <div className="space-y-2">
                    {product.ratingBreakdown.map((row) => {
                      const pct = Math.round((row.count / Math.max(product.reviewsCount, 1)) * 100);
                      return (
                        <div key={row.stars} className="flex items-center gap-3 text-xs">
                          <span className="w-9 text-zinc-400">{row.stars} star</span>
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.07]">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${pct}%` }}
                              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                              className="h-full rounded-full bg-gradient-to-r from-amber-500 to-red-500"
                            />
                          </div>
                          <span className="w-8 text-right font-mono text-zinc-400">{row.count}</span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Review cards */}
                  <div className="space-y-3">
                    {product.reviews.map((rev) => (
                      <div key={rev.id} className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <div
                              className="flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-bold text-white"
                              style={{ background: `linear-gradient(135deg, ${rev.accentFrom}, ${rev.accentTo})` }}
                            >
                              {rev.author.slice(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-white">{rev.author}</p>
                              <p className="text-[11px] text-zinc-500">
                                {rev.plan} · {rev.date}
                              </p>
                            </div>
                          </div>
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-semibold text-amber-300">
                            <Star className="h-3 w-3 fill-current" />
                            {rev.rating}.0
                          </span>
                        </div>
                        <p className="mt-2.5 text-sm text-zinc-300">{rev.comment}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </SpotlightCard>
        </div>

        {/* Right 5/12 sticky plans selector */}
        <div className="lg:col-span-5">
          <div className="blaze-glass sticky top-24 rounded-3xl p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white">Plans</h2>
              <span className="text-xs text-zinc-400">Instant digital license</span>
            </div>

            <div className="mt-4 space-y-2.5" role="radiogroup" aria-label="Select plan">
              {product.plans.map((plan) => {
                const active = plan.id === selectedPlan.id;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setSelectedPlanId(plan.id)}
                    className={cn(
                      'relative flex w-full items-center justify-between rounded-2xl border px-4 py-3.5 text-left transition-all',
                      active
                        ? 'border-red-500/75 bg-red-500/12 shadow-[0_0_24px_-12px_rgba(239,68,68,0.8)]'
                        : 'border-white/[0.08] bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.05]'
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={cn(
                          'flex h-4 w-4 items-center justify-center rounded-full border transition',
                          active ? 'border-red-400 bg-red-500/20' : 'border-zinc-600'
                        )}
                      >
                        {active && <span className="h-2 w-2 rounded-full bg-red-400" />}
                      </span>
                      <span className="text-sm font-semibold text-white">{plan.label}</span>
                      {plan.badge && (
                        <span className="rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-white">
                          {plan.badge}
                        </span>
                      )}
                    </div>
                    <span className="text-sm font-bold text-white">
                      <AnimatedPrice value={format(plan.priceInr)} />
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Summary total */}
            <div className="mt-6 flex items-baseline justify-between border-t border-white/[0.08] pt-5">
              <span className="text-xs font-semibold tracking-wider text-zinc-400 uppercase">
                Total ({selectedPlan.label})
              </span>
              <span className="text-3xl font-extrabold text-white">
                <AnimatedPrice value={format(selectedPlan.priceInr)} />
              </span>
            </div>

            {/* Actions */}
            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  if (!isAuthenticated) {
                    showToast({
                      title: 'Account required',
                      description: 'Please sign in or create an account to purchase.',
                      variant: 'info',
                    });
                    navigate(`/signin?redirect=${encodeURIComponent(`/products/${product.slug}`)}`);
                    return;
                  }
                  setCheckoutOpen(true);
                }}
                className="btn-crimson btn-shimmer flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-bold text-white"
              >
                {!isAuthenticated && <Lock className="h-3.5 w-3.5" />}
                {isAuthenticated ? (
                  <>
                    {t.payNow} · <AnimatedPrice value={format(selectedPlan.priceInr)} />
                  </>
                ) : (
                  'Sign In to Purchase'
                )}
              </button>

              <button
                type="button"
                onClick={handleAddToCart}
                className="flex w-full items-center justify-center gap-2 rounded-full border border-white/12 bg-white/[0.05] py-3 text-sm font-semibold text-zinc-100 transition hover:border-white/25 hover:bg-white/[0.1]"
              >
                <ShoppingCart className="h-4 w-4" />
                {t.addToCart}
              </button>
            </div>

            {!isAuthenticated && (
              <p className="mt-3 text-center text-[11px] text-zinc-500">
                Purchases require an ArjunXCorporation account.
              </p>
            )}

            <Link
              to="/terms#sec-05"
              className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.07] px-3 py-2 text-[11.5px] font-medium text-emerald-300 transition hover:border-emerald-500/40"
            >
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              100% money-back if not delivered on time
            </Link>

            <Link
              to="/contact"
              className="mt-4 flex items-center justify-center gap-1.5 text-xs text-zinc-400 transition hover:text-red-400"
            >
              <Headset className="h-3.5 w-3.5" />
              Need help? Contact support
            </Link>
          </div>
        </div>
      </div>

      <CheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        title={`Order: ${product.name}`}
        summary={`${selectedPlan.label} license · Instant digital fulfillment`}
        totalInr={selectedPlan.priceInr}
        redirectAfterAuth={`/products/${product.slug}`}
        payload={{
          mode: 'single',
          productSlug: product.slug,
          planId: selectedPlan.id,
          quantity: 1,
        }}
      />
    </section>
  );
}
