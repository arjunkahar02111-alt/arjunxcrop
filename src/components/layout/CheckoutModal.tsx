import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, CheckCircle2, Copy, Loader2, Lock, ShieldCheck, Tag, X } from 'lucide-react';
import { api, ApiError, type ApiCouponValidation, type ApiOrder } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import { usePageScrollLock } from '../../utils/scrollLock';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export type CheckoutPayload =
  | { mode: 'cart' }
  | { mode: 'single'; productSlug: string; planId: string; quantity?: number };

interface CheckoutModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  summary: string;
  totalInr: number;
  payload: CheckoutPayload | null;
  redirectAfterAuth: string;
  onOrderComplete?: (order: ApiOrder) => void;
}

const CONFETTI_COLORS = ['#ef4444', '#f87171', '#f5a524', '#ffffff', '#fecaca'];

function loadRazorpayScript(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function CheckoutModal({
  open,
  onClose,
  title,
  summary,
  totalInr,
  payload,
  redirectAfterAuth,
  onOrderComplete,
}: CheckoutModalProps) {
  const navigate = useNavigate();
  const { user, isAuthenticated, appConfig, refreshAuth } = useAuth();
  const { currency, format, syncCartFromServer } = useStore();
  const { showToast } = useToast();
  usePageScrollLock(open);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<ApiOrder | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [couponInput, setCouponInput] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [appliedCoupon, setAppliedCoupon] = useState<ApiCouponValidation | null>(null);

  const effectiveTotalInr = appliedCoupon ? appliedCoupon.finalTotalInr : totalInr;

  const handleClose = () => {
    if (submitting) return;
    setError(null);
    setCouponError(null);
    setCouponInput('');
    setAppliedCoupon(null);
    setCompletedOrder(null);
    onClose();
  };

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setCouponLoading(true);
    setCouponError(null);
    try {
      const res = await api.coupons.validate({ code, subtotalInr: totalInr });
      setAppliedCoupon(res);
      showToast({
        title: `Promo ${res.code} applied`,
        description: `You save ${format(res.discountInr)} on this order.`,
        variant: 'success',
      });
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err instanceof Error ? err.message : 'Invalid promo code.');
    } finally {
      setCouponLoading(false);
    }
  };

  const handleCopy = async (key: string) => {
    try {
      await navigator.clipboard.writeText(key);
      setCopiedKey(key);
      showToast({ title: 'License key copied', variant: 'success' });
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      showToast({ title: 'Copy failed', variant: 'error' });
    }
  };

  const handlePlaceOrder = async () => {
    if (!payload) return;
    if (!isAuthenticated) {
      handleClose();
      navigate(`/signin?redirect=${encodeURIComponent(redirectAfterAuth)}`);
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await api.orders.checkout(
        payload.mode === 'cart'
          ? {
              mode: 'cart',
              currency: currency.code,
              couponCode: appliedCoupon?.code || undefined,
            }
          : {
              mode: 'single',
              productSlug: payload.productSlug,
              planId: payload.planId,
              quantity: payload.quantity ?? 1,
              currency: currency.code,
              couponCode: appliedCoupon?.code || undefined,
            }
      );

      if (res.mode === 'razorpay' && res.razorpay) {
        const loaded = await loadRazorpayScript();
        if (!loaded || !window.Razorpay) {
          throw new Error('Could not load Razorpay Checkout script.');
        }

        const rzp = new window.Razorpay({
          key: res.razorpay.keyId,
          amount: res.razorpay.amount,
          currency: res.razorpay.currency,
          name: res.razorpay.name,
          description: res.razorpay.description,
          order_id: res.razorpay.orderId,
          prefill: res.razorpay.prefill,
          theme: { color: '#dc2626' },
          handler: async (response: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            try {
              const verified = await api.orders.verify({
                orderId: res.order.id,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              });
              setCompletedOrder(verified.order);
              await syncCartFromServer();
              await refreshAuth();
              onOrderComplete?.(verified.order);
              showToast({
                title: 'Payment verified!',
                description: `Order ${verified.order.orderNumber} confirmed.`,
                variant: 'success',
              });
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Payment verification failed.');
            } finally {
              setSubmitting(false);
            }
          },
          modal: {
            ondismiss: () => {
              setSubmitting(false);
            },
          },
        });

        rzp.open();
        return;
      }

      // Sandbox order completed server-side with real persisted order & license keys
      setCompletedOrder(res.order);
      await syncCartFromServer();
      await refreshAuth();
      onOrderComplete?.(res.order);
      showToast({
        title: 'Order confirmed!',
        description: `${res.order.orderNumber} · ${res.order.licenses.length} license(s) issued.`,
        variant: 'success',
      });
      setSubmitting(false);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        showToast({
          title: 'Account required',
          description: 'Please sign in to complete your purchase.',
          variant: 'info',
        });
        setSubmitting(false);
        handleClose();
        navigate(`/signin?redirect=${encodeURIComponent(redirectAfterAuth)}`);
        return;
      }
      setError(err instanceof Error ? err.message : 'Unable to complete checkout.');
      setSubmitting(false);
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[900] flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Checkout"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="absolute inset-0 bg-black/78 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-white/12 bg-[#120507]/95 p-6 shadow-[0_32px_90px_-20px_rgba(0,0,0,0.92)] backdrop-blur-2xl"
          >
            <button
              type="button"
              onClick={handleClose}
              className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-zinc-400 transition hover:text-white"
              aria-label="Close checkout"
            >
              <X className="h-4 w-4" />
            </button>

            {completedOrder ? (
              <div className="relative overflow-hidden py-4 text-center">
                <div className="pointer-events-none absolute inset-x-0 top-0 h-40">
                  {Array.from({ length: 16 }).map((_, i) => (
                    <span
                      key={i}
                      className="absolute top-0 h-2.5 w-1.5 rounded-full"
                      style={{
                        left: `${8 + i * 5.8}%`,
                        backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                        animation: `payment-success-confetti-fall ${1.1 + (i % 4) * 0.25}s ease-out ${
                          (i % 5) * 0.08
                        }s forwards`,
                      }}
                    />
                  ))}
                </div>

                <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
                <h3 className="mt-3 text-xl font-bold text-white">Order Confirmed</h3>
                <p className="mt-1 font-mono text-xs text-red-300">{completedOrder.orderNumber}</p>

                <div
                  className="ax-modal-scroll mt-4 max-h-44 space-y-2 overflow-y-auto overscroll-contain text-left"
                  data-lenis-prevent
                >
                  {completedOrder.licenses.map((lic) => (
                    <div
                      key={lic.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-zinc-200">
                          {lic.productName} · {lic.planLabel}
                        </p>
                        <p className="mt-0.5 truncate font-mono text-xs font-bold text-red-300">
                          {lic.key}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(lic.key)}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 text-zinc-300 transition hover:border-red-500/50 hover:text-white"
                        aria-label={`Copy ${lic.key}`}
                      >
                        {copiedKey === lic.key ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>

                <div className="mt-5 flex items-center justify-center gap-3">
                  <Link
                    to="/dashboard"
                    onClick={handleClose}
                    className="btn-crimson btn-shimmer rounded-full px-5 py-2.5 text-sm font-bold text-white"
                  >
                    Open Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="rounded-full border border-white/12 px-5 py-2.5 text-sm font-semibold text-zinc-300 transition hover:text-white"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : !isAuthenticated ? (
              <div className="py-4 text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-red-500/30 bg-red-500/12 text-red-400">
                  <Lock className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-lg font-bold text-white">Account Required to Purchase</h3>
                <p className="mt-2 text-sm text-zinc-400">
                  Sign in or create an ArjunXCorporation account so your order and license keys are securely stored.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    navigate(`/signin?redirect=${encodeURIComponent(redirectAfterAuth)}`);
                  }}
                  className="btn-crimson btn-shimmer mt-5 w-full rounded-full py-3 text-sm font-bold text-white"
                >
                  Sign In / Create Account
                </button>
              </div>
            ) : (
              <>
                <div className="inline-flex items-center gap-1.5 rounded-full border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-[11px] font-semibold text-red-300">
                  <Lock className="h-3 w-3" />
                  {appConfig.paymentsMode === 'razorpay' ? 'Razorpay Checkout' : 'Sandbox Order Mode'}
                </div>
                <h3 className="mt-3 text-lg font-bold text-white">{title}</h3>
                <p className="mt-1 text-sm text-zinc-400">{summary}</p>

                <div className="mt-4 space-y-2 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-400">Account</span>
                    <span className="truncate font-medium text-zinc-200">{user?.email}</span>
                  </div>

                  {/* Promo Coupon Box */}
                  <div className="border-t border-white/[0.06] pt-2.5">
                    {appliedCoupon ? (
                      <div className="flex items-center justify-between rounded-xl border border-emerald-500/35 bg-emerald-500/12 px-3 py-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-mono font-bold text-emerald-300">
                          <Tag className="h-3.5 w-3.5" />
                          {appliedCoupon.code} (-{format(appliedCoupon.discountInr)})
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setAppliedCoupon(null);
                            setCouponInput('');
                          }}
                          className="text-zinc-400 hover:text-white"
                          aria-label="Remove coupon"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={couponInput}
                          onChange={(e) => {
                            setCouponInput(e.target.value.toUpperCase());
                            if (couponError) setCouponError(null);
                          }}
                          placeholder="Promo code (optional)"
                          className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/50 px-3 py-1.5 font-mono text-xs text-white uppercase placeholder-zinc-500 outline-none focus:border-red-500/55"
                        />
                        <button
                          type="button"
                          disabled={couponLoading || !couponInput.trim()}
                          onClick={() => void handleApplyCoupon()}
                          className="shrink-0 rounded-xl border border-red-500/35 bg-red-500/14 px-3.5 py-1.5 text-xs font-bold text-red-200 transition hover:bg-red-500/24 hover:text-white disabled:opacity-45"
                        >
                          {couponLoading ? '…' : 'Apply'}
                        </button>
                      </div>
                    )}
                    {couponError && <p className="mt-1.5 text-[11px] text-red-300">{couponError}</p>}
                  </div>

                  <div className="flex items-center justify-between border-t border-white/[0.06] pt-2">
                    <span className="text-zinc-400">Order Total</span>
                    <div className="flex items-baseline gap-2">
                      {appliedCoupon && (
                        <span className="text-xs text-zinc-500 line-through">
                          {format(totalInr)}
                        </span>
                      )}
                      <span className="text-lg font-extrabold text-white">
                        {format(effectiveTotalInr)}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-1 text-xs text-zinc-500">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    {appConfig.paymentsMode === 'razorpay'
                      ? 'Verified server-side with HMAC-SHA256 before issuing license keys.'
                      : 'Prices & coupons validated on server. Instant license key saved to your dashboard.'}
                  </div>
                </div>

                {error && (
                  <p className="mt-3 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                    {error}
                  </p>
                )}

                <button
                  type="button"
                  disabled={submitting}
                  onClick={handlePlaceOrder}
                  className="btn-crimson btn-shimmer mt-5 flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-bold text-white disabled:opacity-65"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Processing...
                    </>
                  ) : appConfig.paymentsMode === 'razorpay' ? (
                    `Pay ${format(effectiveTotalInr)}`
                  ) : (
                    `Confirm Order (${format(effectiveTotalInr)})`
                  )}
                </button>
              </>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
