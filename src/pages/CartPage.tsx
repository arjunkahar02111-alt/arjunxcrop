import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Lock, ShoppingBag, Trash2 } from 'lucide-react';
import { SITE_CONFIG } from '../data/siteConfig';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { AnimatedPrice } from '../components/effects/AnimatedPrice';
import { CheckoutModal, type CheckoutPayload } from '../components/layout/CheckoutModal';

export function CartPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { cart, cartCount, cartSubtotalInr, removeFromCart, clearCart, format } = useStore();
  const { showToast } = useToast();
  const [checkoutTarget, setCheckoutTarget] = useState<{
    title: string;
    totalInr: number;
    payload: CheckoutPayload;
  } | null>(null);

  useEffect(() => {
    document.title = `Cart — ${SITE_CONFIG.brandFull}`;
  }, []);

  const openCheckout = (target: { title: string; totalInr: number; payload: CheckoutPayload }) => {
    if (!isAuthenticated) {
      showToast({
        title: 'Account required',
        description: 'Please sign in or create an account to complete checkout.',
        variant: 'info',
      });
      navigate('/signin?redirect=/cart');
      return;
    }
    setCheckoutTarget(target);
  };

  return (
    <section className="mx-auto max-w-6xl px-5 pt-28 pb-32 sm:px-8 sm:pt-32 lg:pb-20">
      <Link
        to="/products"
        className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-1.5 text-xs font-semibold text-zinc-300 transition hover:border-red-500/40 hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Continue shopping
      </Link>

      <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">Your Cart</h1>

      {cart.length === 0 ? (
        <div className="blaze-glass mt-8 flex flex-col items-center justify-center rounded-3xl px-6 py-20 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-red-500/25 bg-red-500/10 text-red-400">
            <ShoppingBag className="h-6 w-6" />
          </span>
          <h2 className="mt-5 text-xl font-bold text-white">Your cart is empty</h2>
          <p className="mt-2 max-w-sm text-sm text-zinc-400">
            Explore the catalog and pick a plan to add items to your bag.
          </p>
          <Link
            to="/products"
            className="btn-crimson btn-shimmer mt-6 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold text-white"
          >
            Browse Products <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-8">
            <div className="hidden grid-cols-[1.6fr_0.8fr_0.7fr_auto] px-5 text-[11px] font-semibold tracking-[0.16em] text-zinc-500 uppercase sm:grid">
              <span>Product</span>
              <span>Duration</span>
              <span>Price</span>
              <span className="w-8" />
            </div>

            <AnimatePresence mode="popLayout">
              {cart.map((entry) => (
                <motion.div
                  layout
                  key={`${entry.productSlug}-${entry.planId}`}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -32 }}
                  transition={{ duration: 0.25 }}
                  className="blaze-glass grid grid-cols-1 items-center gap-4 rounded-2xl p-4 sm:grid-cols-[1.6fr_0.8fr_0.7fr_auto] sm:px-5"
                >
                  <div className="flex items-center gap-3.5">
                    <img
                      src={entry.image}
                      alt={entry.productName}
                      className="h-14 w-24 shrink-0 rounded-xl border border-white/10 object-cover"
                    />
                    <div className="min-w-0">
                      <Link
                        to={`/products/${entry.productSlug}`}
                        className="truncate text-sm font-bold text-white transition hover:text-red-400"
                      >
                        {entry.productName}
                      </Link>
                      <button
                        type="button"
                        onClick={() =>
                          openCheckout({
                            title: `Order: ${entry.productName} (${entry.planLabel})`,
                            totalInr: entry.unitPriceInr * entry.quantity,
                            payload: {
                              mode: 'single',
                              productSlug: entry.productSlug,
                              planId: entry.planId,
                              quantity: entry.quantity,
                            },
                          })
                        }
                        className="mt-0.5 block text-xs font-medium text-red-400 hover:underline"
                      >
                        Buy only this
                      </button>
                    </div>
                  </div>

                  <div className="text-sm text-zinc-300">
                    {entry.planLabel}
                    {entry.quantity > 1 && <span className="ml-1.5 text-xs text-zinc-500">×{entry.quantity}</span>}
                  </div>

                  <div className="text-sm font-bold text-white">
                    <AnimatedPrice value={format(entry.unitPriceInr * entry.quantity)} />
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      void removeFromCart(entry.productSlug, entry.planId);
                      showToast({ title: 'Removed from cart', description: entry.productName, variant: 'info' });
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-zinc-400 transition hover:border-red-500/40 hover:bg-red-500/15 hover:text-red-300"
                    aria-label={`Remove ${entry.productName}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          <div className="lg:col-span-4">
            <div className="blaze-glass sticky top-24 rounded-3xl p-6">
              <h2 className="text-base font-bold text-white">Order summary</h2>

              <div className="mt-5 space-y-3 border-b border-white/[0.08] pb-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-zinc-400">Items</span>
                  <span className="font-semibold text-white">{cartCount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Subtotal</span>
                  <span className="font-semibold text-white">
                    <AnimatedPrice value={format(cartSubtotalInr)} />
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-baseline justify-between">
                <span className="text-sm font-semibold text-zinc-200">Total</span>
                <span className="text-2xl font-extrabold text-white">
                  <AnimatedPrice value={format(cartSubtotalInr)} />
                </span>
              </div>

              <button
                type="button"
                onClick={() =>
                  openCheckout({
                    title: `Cart Checkout (${cartCount} ${cartCount === 1 ? 'item' : 'items'})`,
                    totalInr: cartSubtotalInr,
                    payload: { mode: 'cart' },
                  })
                }
                className="btn-crimson btn-shimmer mt-6 flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-bold text-white"
              >
                {!isAuthenticated && <Lock className="h-3.5 w-3.5" />}
                {isAuthenticated ? 'Checkout' : 'Sign In to Checkout'}
                <ArrowRight className="h-4 w-4" />
              </button>

              <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-zinc-500">
                <Lock className="h-3.5 w-3.5 text-emerald-400" />
                {isAuthenticated ? 'Protected server checkout' : 'Account required to purchase'}
              </p>

              <button
                type="button"
                onClick={() => {
                  void clearCart();
                  showToast({ title: 'Cart cleared', variant: 'info' });
                }}
                className="mt-4 w-full text-center text-xs font-medium text-zinc-500 transition hover:text-red-400"
              >
                Clear cart
              </button>
            </div>
          </div>
        </div>
      )}

      <CheckoutModal
        open={Boolean(checkoutTarget)}
        onClose={() => setCheckoutTarget(null)}
        title={checkoutTarget?.title ?? 'Checkout'}
        summary="Server-verified checkout issuing unique license keys to your account."
        totalInr={checkoutTarget?.totalInr ?? 0}
        payload={checkoutTarget?.payload ?? null}
        redirectAfterAuth="/cart"
      />
    </section>
  );
}
