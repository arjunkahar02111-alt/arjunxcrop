import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Check,
  Coins,
  Copy,
  Gift,
  History,
  KeyRound,
  Loader2,
  LogOut,
  Package,
  Shield,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { SITE_CONFIG } from '../data/siteConfig';
import {
  api,
  type ApiAdminOverview,
  type ApiMemberOsintLog,
  type ApiOrder,
  type ApiReferralSummary,
} from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { SpotlightCard } from '../components/effects/SpotlightCard';
import { BuyTokensModal } from '../components/ui/BuyTokensModal';

export function DashboardPage() {
  const navigate = useNavigate();
  const { user, loading, isAuthenticated, logout } = useAuth();
  const { format, cartCount } = useStore();
  const { showToast } = useToast();

  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [osintLogs, setOsintLogs] = useState<ApiMemberOsintLog[]>([]);
  const [osintLogsLoading, setOsintLogsLoading] = useState(true);
  const [referral, setReferral] = useState<ApiReferralSummary | null>(null);
  const [adminOverview, setAdminOverview] = useState<ApiAdminOverview | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [buyTokensOpen, setBuyTokensOpen] = useState(false);
  const signingOutRef = useRef(false);

  useEffect(() => {
    document.title = `Dashboard — ${SITE_CONFIG.brandFull}`;
  }, []);

  useEffect(() => {
    if (!loading && !isAuthenticated && !signingOutRef.current) {
      navigate('/signin?redirect=/dashboard', { replace: true });
    }
  }, [loading, isAuthenticated, navigate]);

  useEffect(() => {
    if (!isAuthenticated || !user) return;
    let active = true;
    (async () => {
      setOrdersLoading(true);
      setOsintLogsLoading(true);
      const [ordersRes, logsRes, refRes] = await Promise.allSettled([
        api.orders.list(),
        api.osint.myLogs(),
        api.referrals.me(),
      ]);
      if (active) {
        if (ordersRes.status === 'fulfilled') setOrders(ordersRes.value.orders);
        if (logsRes.status === 'fulfilled') setOsintLogs(logsRes.value.logs);
        if (refRes.status === 'fulfilled') setReferral(refRes.value);
        setOrdersLoading(false);
        setOsintLogsLoading(false);
      }

      if (user.role === 'admin') {
        try {
          const ov = await api.admin.overview();
          if (active) setAdminOverview(ov);
        } catch {
          // ignore
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [isAuthenticated, user]);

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

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    setPwSaving(true);
    try {
      const res = await api.auth.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      showToast({ title: 'Security updated', description: res.message, variant: 'success' });
    } catch (err) {
      showToast({
        title: 'Password update failed',
        description: err instanceof Error ? err.message : 'Please check your current password.',
        variant: 'error',
      });
    } finally {
      setPwSaving(false);
    }
  };

  const handleLogout = async () => {
    signingOutRef.current = true;
    await logout();
    showToast({ title: 'Signed out', variant: 'info' });
    navigate('/', { replace: true });
  };

  if (loading || !user) {
    return (
      <section className="flex min-h-[70vh] items-center justify-center pt-28">
        <Loader2 className="h-7 w-7 animate-spin text-red-400" />
      </section>
    );
  }

  const paidOrders = orders.filter((o) => o.status === 'paid');
  const activeLicenses = paidOrders.reduce((sum, o) => sum + o.licenses.length, 0);

  return (
    <section className="mx-auto max-w-6xl px-5 pt-28 pb-20 sm:px-8 sm:pt-32">
      {/* Header */}
      <div className="blaze-glass flex flex-col items-start justify-between gap-4 rounded-3xl p-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-red-500/40 bg-red-500/15 font-display text-lg font-extrabold text-white">
            {user.name.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-bold text-white">{user.name}</h1>
              <span className="rounded-full border border-red-500/35 bg-red-500/12 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-red-300 uppercase">
                {user.role}
              </span>
            </div>
            <p className="text-sm text-zinc-400">{user.email}</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/products"
            className="rounded-full border border-white/12 bg-white/[0.05] px-4 py-2 text-xs font-semibold text-zinc-200 transition hover:border-red-500/40 hover:text-white"
          >
            Browse Solutions
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-4 py-2 text-xs font-semibold text-zinc-300 transition hover:border-red-500/50 hover:bg-red-500/15 hover:text-red-200"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SpotlightCard className="p-5">
          <p className="flex items-center gap-2 text-xs font-semibold tracking-wider text-zinc-400 uppercase">
            <Package className="h-3.5 w-3.5 text-red-400" /> Orders
          </p>
          <p className="mt-2 font-display text-3xl font-extrabold text-white">{orders.length}</p>
        </SpotlightCard>
        <SpotlightCard className="p-5">
          <p className="flex items-center gap-2 text-xs font-semibold tracking-wider text-zinc-400 uppercase">
            <KeyRound className="h-3.5 w-3.5 text-red-400" /> Active Licenses
          </p>
          <p className="mt-2 font-display text-3xl font-extrabold text-white">{activeLicenses}</p>
        </SpotlightCard>
        <SpotlightCard className="p-5">
          <p className="flex items-center gap-2 text-xs font-semibold tracking-wider text-zinc-400 uppercase">
            <ShoppingBag className="h-3.5 w-3.5 text-red-400" /> Cart Items
          </p>
          <p className="mt-2 font-display text-3xl font-extrabold text-white">{cartCount}</p>
        </SpotlightCard>
        <SpotlightCard className="flex flex-col justify-between p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-xs font-semibold tracking-wider text-zinc-400 uppercase">
              <Coins className="h-3.5 w-3.5 text-red-400" /> OSINT Tokens
            </p>
            <Link
              to="/osint#vehicle-lookup"
              className="font-mono text-[10px] font-semibold tracking-wider text-red-400 uppercase transition hover:text-red-300"
            >
              Lookup ↗
            </Link>
          </div>
          <div className="mt-2 flex items-end justify-between gap-2">
            <p className="font-display text-3xl font-extrabold text-white tabular-nums">
              {user.osintTokens ?? 0}
            </p>
            <button
              type="button"
              onClick={() => setBuyTokensOpen(true)}
              className="rounded-lg border border-red-500/35 bg-red-500/12 px-2.5 py-1 font-mono text-[10px] font-bold tracking-wider text-red-200 uppercase transition hover:border-red-400 hover:bg-red-500/24 hover:text-white"
            >
              Buy Tokens
            </button>
          </div>
        </SpotlightCard>
      </div>

      <BuyTokensModal open={buyTokensOpen} onClose={() => setBuyTokensOpen(false)} />

      {/* Admin overview (visible only to admins) */}
      {adminOverview && (
        <SpotlightCard className="mt-6 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-white">
                <Shield className="h-4 w-4 text-red-400" /> Admin Overview
              </h2>
              <p className="text-xs text-zinc-400">Live store-wide metrics &amp; management</p>
            </div>
            <Link
              to="/admin"
              className="btn-crimson btn-shimmer inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold text-white"
            >
              Open Admin Console →
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
              <p className="flex items-center gap-1.5 text-[11px] text-zinc-400 uppercase">
                <Users className="h-3 w-3" /> Users
              </p>
              <p className="mt-1 text-xl font-extrabold text-white">{adminOverview.usersCount}</p>
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
              <p className="text-[11px] text-zinc-400 uppercase">Total Orders</p>
              <p className="mt-1 text-xl font-extrabold text-white">{adminOverview.totalOrders}</p>
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
              <p className="text-[11px] text-zinc-400 uppercase">Paid Orders</p>
              <p className="mt-1 text-xl font-extrabold text-emerald-400">{adminOverview.paidOrders}</p>
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
              <p className="text-[11px] text-zinc-400 uppercase">Revenue</p>
              <p className="mt-1 text-xl font-extrabold text-white">{format(adminOverview.revenueInr)}</p>
            </div>
          </div>
        </SpotlightCard>
      )}

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Orders & issued license keys */}
        <div className="space-y-4 lg:col-span-8">
          <h2 className="font-display text-xl font-bold text-white">Orders &amp; Licenses</h2>

          {ordersLoading ? (
            <div className="blaze-glass flex items-center justify-center rounded-2xl p-12">
              <Loader2 className="h-6 w-6 animate-spin text-red-400" />
            </div>
          ) : orders.length === 0 ? (
            <div className="blaze-glass rounded-2xl p-10 text-center">
              <p className="text-sm text-zinc-400">No orders yet.</p>
              <Link
                to="/products"
                className="btn-crimson mt-4 inline-flex rounded-full px-5 py-2 text-xs font-bold text-white"
              >
                Explore Solutions
              </Link>
            </div>
          ) : (
            orders.map((order) => (
              <div key={order.id} className="blaze-glass rounded-2xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] pb-3">
                  <div>
                    <p className="font-mono text-sm font-bold text-white">{order.orderNumber}</p>
                    <p className="text-xs text-zinc-500">
                      {new Date(order.createdAt).toLocaleString()} · {order.paymentProvider}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase ${
                        order.status === 'paid'
                          ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/35'
                          : 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/35'
                      }`}
                    >
                      {order.status}
                    </span>
                    <span className="text-sm font-extrabold text-white">{format(order.totalInr)}</span>
                  </div>
                </div>

                {/* Items */}
                <div className="mt-3 space-y-1.5 text-xs text-zinc-300">
                  {order.items.map((item, idx) => (
                    <div key={`${item.productSlug}-${idx}`} className="flex justify-between">
                      <span>
                        {item.productName} ({item.planLabel}) × {item.quantity}
                      </span>
                      <span className="text-zinc-400">{format(item.unitPriceInr * item.quantity)}</span>
                    </div>
                  ))}
                </div>

                {/* Licenses */}
                {order.licenses.length > 0 && (
                  <div className="mt-4 space-y-2 border-t border-white/[0.07] pt-3">
                    <p className="text-[10px] font-semibold tracking-[0.16em] text-zinc-500 uppercase">
                      Issued License Keys
                    </p>
                    {order.licenses.map((lic) => (
                      <div
                        key={lic.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-black/35 px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-mono text-xs font-bold text-red-300">{lic.key}</p>
                          <p className="text-[11px] text-zinc-500">
                            {lic.productName} ·{' '}
                            {lic.expiresAt
                              ? `Expires ${new Date(lic.expiresAt).toLocaleDateString()}`
                              : 'Lifetime'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopy(lic.key)}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/10 px-2.5 text-[11px] font-semibold text-zinc-300 transition hover:border-red-500/45 hover:text-white"
                        >
                          {copiedKey === lic.key ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-400" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" /> Copy
                            </>
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}

          {/* Cross-device MongoDB-synced OSINT Lookup History */}
          <div className="pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-display text-xl font-bold text-white">
                <History className="h-4.5 w-4.5 text-red-400" />
                OSINT Search History
              </h2>
              <Link
                to="/osint#vehicle-lookup"
                className="font-mono text-[11px] font-semibold tracking-wider text-red-400 uppercase transition hover:text-red-300"
              >
                New Lookup ↗
              </Link>
            </div>

            {osintLogsLoading ? (
              <div className="blaze-glass mt-4 flex items-center justify-center rounded-2xl p-10">
                <Loader2 className="h-5 w-5 animate-spin text-red-400" />
              </div>
            ) : osintLogs.length === 0 ? (
              <div className="blaze-glass mt-4 rounded-2xl p-8 text-center">
                <p className="text-sm text-zinc-400">No vehicle lookups recorded yet.</p>
                <Link
                  to="/osint#vehicle-lookup"
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-red-500/35 bg-red-500/12 px-4 py-1.5 text-xs font-semibold text-red-200 transition hover:border-red-400 hover:bg-red-500/22 hover:text-white"
                >
                  Open OSINT Console
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : (
              <div className="blaze-glass mt-4 overflow-hidden rounded-2xl">
                <div className="divide-y divide-white/[0.06]">
                  {osintLogs.slice(0, 15).map((log) => (
                    <div
                      key={log.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-white/[0.025]"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm font-bold tracking-wider text-white">
                            {log.query}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase ${
                              log.status === 'success'
                                ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/35'
                                : log.status === 'not_found'
                                  ? 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/35'
                                  : 'bg-red-500/15 text-red-300 ring-1 ring-red-500/35'
                            }`}
                          >
                            {log.status === 'not_found' ? 'Not Found' : log.status}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-zinc-400">
                          {log.vehicleTitle || log.note || 'Vehicle lookup'}
                          {log.ownerName ? ` · ${log.ownerName}` : ''}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-3">
                        <div className="text-right font-mono">
                          <p className="text-[11px] font-semibold text-zinc-200 tabular-nums">
                            {log.tokensCharged > 0 ? `-${log.tokensCharged} tok` : '0 tok'}
                          </p>
                          <p className="text-[10px] text-zinc-500">
                            {new Date(log.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <Link
                          to={`/osint?plate=${encodeURIComponent(log.query)}#vehicle-lookup`}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 text-[11px] font-semibold text-zinc-200 transition hover:border-red-500/45 hover:bg-red-500/14 hover:text-white"
                        >
                          Open
                          <ArrowUpRight className="h-3 w-3 text-red-400" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Security & Referral Program */}
        <div className="space-y-6 lg:col-span-4">
          {referral && (
            <div className="blaze-glass rounded-2xl p-6">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-red-500/35 bg-red-500/14 text-red-400">
                  <Gift className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-white">Invite &amp; Earn Tokens</h2>
                  <p className="text-[11px] text-zinc-400">
                    +{referral.bonusPerReferral} OSINT tokens for you &amp; your friend
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between rounded-xl border border-white/10 bg-black/45 px-3 py-2">
                <span className="truncate font-mono text-xs font-bold tracking-wider text-red-300">
                  {referral.referralCode}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    void handleCopy(
                      `${window.location.origin}/signin?ref=${encodeURIComponent(referral.referralCode)}`
                    )
                  }
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-red-500/35 bg-red-500/14 px-2.5 py-1 text-[10.5px] font-bold text-red-100 transition hover:bg-red-500/24 hover:text-white"
                >
                  <Copy className="h-3 w-3" /> Copy Link
                </button>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2.5 text-center">
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-2.5">
                  <p className="font-mono text-[9.5px] text-zinc-500 uppercase">Joined</p>
                  <p className="mt-0.5 font-display text-xl font-bold text-white tabular-nums">
                    {referral.referralsCount}
                  </p>
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-2.5">
                  <p className="font-mono text-[9.5px] text-zinc-500 uppercase">Earned</p>
                  <p className="mt-0.5 font-display text-xl font-bold text-emerald-400 tabular-nums">
                    +{referral.totalBonusEarned}
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="blaze-glass sticky top-24 rounded-2xl p-6">
            <h2 className="text-base font-bold text-white">Security</h2>
            <p className="mt-1 text-xs text-zinc-400">
              Update your account password. Other active sessions will be signed out.
            </p>
            <form onSubmit={handlePasswordChange} className="mt-5 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-300">
                  Current Password
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white outline-none focus:border-red-500/60"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-300">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 8 characters"
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white outline-none focus:border-red-500/60"
                />
              </div>
              <button
                type="submit"
                disabled={pwSaving}
                className="btn-crimson btn-shimmer w-full rounded-full py-2.5 text-xs font-bold text-white disabled:opacity-65"
              >
                {pwSaving ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
