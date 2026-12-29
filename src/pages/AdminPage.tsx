import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Check,
  Coins,
  Copy,
  Download,
  KeyRound,
  LayoutDashboard,
  Loader2,
  Megaphone,
  MessageSquarePlus,
  MessageSquareText,
  Package,
  RefreshCw,
  Search,
  SearchCheck,
  Shield,
  ShieldAlert,
  SlidersHorizontal,
  Tag,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { SITE_CONFIG } from '../data/siteConfig';
import {
  api,
  ApiError,
  type ApiAdminLicenseRow,
  type ApiAdminNotificationRow,
  type ApiAdminOrderRow,
  type ApiAdminOsintHealth,
  type ApiAdminOsintLog,
  type ApiAdminOverview,
  type ApiAdminUserRow,
  type ApiAuditLog,
  type ApiCoupon,
  type ApiSiteSettings,
  type ApiTicket,
  type ApiTokenRequest,
} from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { SpotlightCard } from '../components/effects/SpotlightCard';
import { AdminBroadcastsTab } from '../components/admin/AdminBroadcastsTab';
import { AdminCouponsTab } from '../components/admin/AdminCouponsTab';
import { AdminTicketsTab } from '../components/admin/AdminTicketsTab';
import { AdminSettingsTab } from '../components/admin/AdminSettingsTab';
import { usePageScrollLock } from '../utils/scrollLock';
import { cn } from '../utils/format';

type AdminTab =
  | 'overview'
  | 'users'
  | 'orders'
  | 'licenses'
  | 'osint'
  | 'broadcasts'
  | 'coupons'
  | 'tickets'
  | 'settings'
  | 'audit';

const ORDER_STATUS_STYLES: Record<string, string> = {
  paid: 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/35',
  pending: 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/35',
  refunded: 'bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/35',
  cancelled: 'bg-zinc-500/15 text-zinc-300 ring-1 ring-zinc-500/35',
};

export function AdminPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const { format } = useStore();
  const { showToast } = useToast();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [refreshing, setRefreshing] = useState(false);
  const [initialLoaded, setInitialLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null);

  const [overview, setOverview] = useState<ApiAdminOverview | null>(null);
  const [users, setUsers] = useState<ApiAdminUserRow[]>([]);
  const [orders, setOrders] = useState<ApiAdminOrderRow[]>([]);
  const [licenses, setLicenses] = useState<ApiAdminLicenseRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<ApiAuditLog[]>([]);
  const [osintLogs, setOsintLogs] = useState<ApiAdminOsintLog[]>([]);
  const [tokenRequests, setTokenRequests] = useState<ApiTokenRequest[]>([]);
  const [notifications, setNotifications] = useState<ApiAdminNotificationRow[]>([]);
  const [coupons, setCoupons] = useState<ApiCoupon[]>([]);
  const [tickets, setTickets] = useState<ApiTicket[]>([]);
  const [siteSettings, setSiteSettings] = useState<ApiSiteSettings>({
    maintenanceMode: false,
    maintenanceMessage:
      'We are deploying a scheduled upgrade to improve speed and reliability. Back online shortly.',
    freeSignupTokens: 10,
    osintVehicleCost: 10,
    referralBonusTokens: 10,
  });
  const [broadcastPresetUserId, setBroadcastPresetUserId] = useState<string | null>(null);
  const [osintHealth, setOsintHealth] = useState<ApiAdminOsintHealth | null>(null);
  const [checkingOsintHealth, setCheckingOsintHealth] = useState(false);

  const [osintQuery, setOsintQuery] = useState('');
  const [osintStatusFilter, setOsintStatusFilter] = useState('all');

  const [userQuery, setUserQuery] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [userStatusFilter, setUserStatusFilter] = useState('all');

  const [orderQuery, setOrderQuery] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [orderProviderFilter, setOrderProviderFilter] = useState('all');

  const [licenseQuery, setLicenseQuery] = useState('');
  const [licenseStatusFilter, setLicenseStatusFilter] = useState('all');

  const [selectedUser, setSelectedUser] = useState<ApiAdminUserRow | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<ApiAdminOrderRow | null>(null);
  const [orderNotesDraft, setOrderNotesDraft] = useState('');
  const [tokenDeltaDraft, setTokenDeltaDraft] = useState('50');
  const [tokenNoteDraft, setTokenNoteDraft] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    document.title = `Admin Console — ${SITE_CONFIG.brandFull}`;
  }, []);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/signin?redirect=/admin', { replace: true });
    }
  }, [authLoading, isAuthenticated, navigate]);

  const loadAll = useCallback(async () => {
    if (!user || user.role !== 'admin') return;
    setRefreshing(true);
    setLoadError(null);
    try {
      const data = await api.admin.bootstrap();
      setOverview(data.overview);
      setUsers(data.users);
      setOrders(data.orders);
      setLicenses(data.licenses);
      setAuditLogs(data.auditLogs);
      setOsintLogs(data.osintLogs || []);
      setTokenRequests(data.tokenRequests || []);
      setNotifications(data.notifications || []);
      setCoupons(data.coupons || []);
      setTickets(data.tickets || []);
      if (data.siteSettings) setSiteSettings(data.siteSettings);
      setLastUpdatedAt(new Date());
      setInitialLoaded(true);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        showToast({
          title: 'Session expired',
          description: 'Please sign in again to access the Admin Console.',
          variant: 'info',
        });
        navigate('/signin?redirect=/admin', { replace: true });
        return;
      }
      const msg = err instanceof Error ? err.message : 'Unable to load live admin data.';
      setLoadError(msg);
      showToast({
        title: 'Failed to load admin data',
        description: msg,
        variant: 'error',
      });
    } finally {
      setRefreshing(false);
    }
  }, [user, navigate, showToast]);

  const runOsintHealthCheck = useCallback(async () => {
    setCheckingOsintHealth(true);
    try {
      const res = await api.admin.osintHealth();
      setOsintHealth(res);
    } catch (err) {
      setOsintHealth({
        ok: false,
        status: 'offline',
        host: null,
        httpStatus: null,
        latencyMs: null,
        hasJson: false,
        checkedAt: new Date().toISOString(),
        error: err instanceof Error ? err.message : 'Unable to probe OSINT API.',
      });
    } finally {
      setCheckingOsintHealth(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated && user?.role === 'admin') {
      void loadAll();
    }
  }, [isAuthenticated, user, loadAll]);

  useEffect(() => {
    if (tab === 'osint' && !osintHealth && !checkingOsintHealth && user?.role === 'admin') {
      void runOsintHealthCheck();
    }
  }, [tab, osintHealth, checkingOsintHealth, user, runOsintHealthCheck]);

  usePageScrollLock(Boolean(selectedUser || selectedOrder));

  useEffect(() => {
    if (!selectedUser && !selectedOrder) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedUser(null);
        setSelectedOrder(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedUser, selectedOrder]);

  useEffect(() => {
    if (selectedOrder) setOrderNotesDraft(selectedOrder.notes || '');
  }, [selectedOrder]);

  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (q && !u.name.toLowerCase().includes(q) && !u.email.toLowerCase().includes(q)) return false;
      if (userRoleFilter !== 'all' && u.role !== userRoleFilter) return false;
      if (userStatusFilter !== 'all' && u.status !== userStatusFilter) return false;
      return true;
    });
  }, [users, userQuery, userRoleFilter, userStatusFilter]);

  const filteredOrders = useMemo(() => {
    const q = orderQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (
        q &&
        !o.orderNumber.toLowerCase().includes(q) &&
        !o.userEmail.toLowerCase().includes(q) &&
        !o.userName.toLowerCase().includes(q) &&
        !o.items.some((i) => i.productName.toLowerCase().includes(q))
      ) {
        return false;
      }
      if (orderStatusFilter !== 'all' && o.status !== orderStatusFilter) return false;
      if (orderProviderFilter !== 'all' && o.paymentProvider !== orderProviderFilter) return false;
      return true;
    });
  }, [orders, orderQuery, orderStatusFilter, orderProviderFilter]);

  const filteredLicenses = useMemo(() => {
    const q = licenseQuery.trim().toLowerCase();
    return licenses.filter((l) => {
      if (
        q &&
        !l.key.toLowerCase().includes(q) &&
        !l.userEmail.toLowerCase().includes(q) &&
        !l.productName.toLowerCase().includes(q) &&
        !l.orderNumber.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (licenseStatusFilter !== 'all' && l.status !== licenseStatusFilter) return false;
      return true;
    });
  }, [licenses, licenseQuery, licenseStatusFilter]);

  const filteredOsintLogs = useMemo(() => {
    const q = osintQuery.trim().toLowerCase();
    return osintLogs.filter((l) => {
      if (osintStatusFilter !== 'all' && l.status !== osintStatusFilter) return false;
      if (!q) return true;
      return (
        l.query.toLowerCase().includes(q) ||
        l.userName.toLowerCase().includes(q) ||
        l.userEmail.toLowerCase().includes(q) ||
        (l.vehicleTitle || '').toLowerCase().includes(q) ||
        (l.ownerName || '').toLowerCase().includes(q)
      );
    });
  }, [osintLogs, osintQuery, osintStatusFilter]);

  const copyText = async (val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(val);
      showToast({ title: 'Copied to clipboard', variant: 'success' });
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      showToast({ title: 'Copy failed', variant: 'error' });
    }
  };

  const handleUserPatch = async (
    target: ApiAdminUserRow,
    patch: { role?: 'user' | 'admin'; status?: 'active' | 'suspended' }
  ) => {
    setSavingId(target.id);
    try {
      const res = await api.admin.updateUser(target.id, patch);
      setUsers((prev) => prev.map((u) => (u.id === target.id ? res.user : u)));
      if (selectedUser?.id === target.id) setSelectedUser(res.user);
      showToast({ title: 'User updated', description: res.user.email, variant: 'success' });
      void loadAll();
    } catch (err) {
      showToast({
        title: 'Update failed',
        description: err instanceof Error ? err.message : 'Unable to update user.',
        variant: 'error',
      });
    } finally {
      setSavingId(null);
    }
  };

  const handleAdjustTokens = async (target: ApiAdminUserRow, delta: number, note = '') => {
    if (!Number.isInteger(delta) || delta === 0) {
      showToast({
        title: 'Enter a whole number',
        description: 'Token adjustment must be a non-zero integer (e.g. 50 or -10).',
        variant: 'error',
      });
      return;
    }
    setSavingId(target.id);
    try {
      const res = await api.admin.adjustUserTokens(target.id, { delta, note });
      setUsers((prev) => prev.map((u) => (u.id === target.id ? res.user : u)));
      if (selectedUser?.id === target.id) setSelectedUser(res.user);
      setTokenNoteDraft('');
      showToast({
        title: delta > 0 ? `Granted +${delta} tokens` : `Deducted ${Math.abs(delta)} tokens`,
        description: `${res.user.email} · Balance: ${res.user.osintTokens ?? 0}`,
        variant: 'success',
      });
      void loadAll();
    } catch (err) {
      showToast({
        title: 'Token update failed',
        description: err instanceof Error ? err.message : 'Unable to adjust tokens.',
        variant: 'error',
      });
    } finally {
      setSavingId(null);
    }
  };

  const handleResolveTokenRequest = async (
    reqItem: ApiTokenRequest,
    action: 'approve' | 'reject'
  ) => {
    setSavingId(reqItem.id);
    try {
      const res = await api.admin.resolveTokenRequest(reqItem.id, {
        action,
        grantTokens: action === 'approve' ? reqItem.requestedTokens : undefined,
      });
      setTokenRequests((prev) => prev.map((r) => (r.id === reqItem.id ? res.request : r)));
      if (res.user) {
        setUsers((prev) => prev.map((u) => (u.id === res.user!.id ? res.user! : u)));
        if (selectedUser?.id === res.user.id) setSelectedUser(res.user);
      }
      showToast({
        title: action === 'approve' ? `Approved +${reqItem.requestedTokens} tokens` : 'Request rejected',
        description: reqItem.userEmail,
        variant: 'success',
      });
      void loadAll();
    } catch (err) {
      showToast({
        title: 'Action failed',
        description: err instanceof Error ? err.message : 'Unable to update request.',
        variant: 'error',
      });
    } finally {
      setSavingId(null);
    }
  };

  const handleOrderPatch = async (
    target: ApiAdminOrderRow,
    patch: { status?: ApiAdminOrderRow['status']; notes?: string }
  ) => {
    setSavingId(target.id);
    try {
      const res = await api.admin.updateOrder(target.id, patch);
      setOrders((prev) => prev.map((o) => (o.id === target.id ? res.order : o)));
      if (selectedOrder?.id === target.id) setSelectedOrder(res.order);
      showToast({ title: 'Order updated', description: res.order.orderNumber, variant: 'success' });
      void loadAll();
    } catch (err) {
      showToast({
        title: 'Update failed',
        description: err instanceof Error ? err.message : 'Unable to update order.',
        variant: 'error',
      });
    } finally {
      setSavingId(null);
    }
  };

  const handleLicenseToggle = async (lic: ApiAdminLicenseRow) => {
    const nextStatus = lic.status === 'active' ? 'revoked' : 'active';
    setSavingId(lic.id);
    try {
      const res = await api.admin.updateLicense(lic.id, nextStatus);
      setLicenses((prev) => prev.map((l) => (l.id === lic.id ? res.license : l)));
      showToast({
        title: nextStatus === 'revoked' ? 'License revoked' : 'License reactivated',
        description: lic.key,
        variant: 'info',
      });
      void loadAll();
    } catch (err) {
      showToast({
        title: 'Update failed',
        description: err instanceof Error ? err.message : 'Unable to update license.',
        variant: 'error',
      });
    } finally {
      setSavingId(null);
    }
  };

  if (authLoading || !user) {
    return (
      <section className="flex min-h-[70vh] items-center justify-center pt-28">
        <Loader2 className="h-7 w-7 animate-spin text-red-400" />
      </section>
    );
  }

  if (user.role !== 'admin') {
    return (
      <section className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center px-5 pt-28 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-red-500/35 bg-red-500/12 text-red-400">
          <ShieldAlert className="h-6 w-6" />
        </span>
        <h1 className="font-display mt-5 text-2xl font-bold text-white">Admin Access Required</h1>
        <p className="mt-2 text-sm text-zinc-400">
          This command console is restricted to authorized ArjunXCorporation administrators.
        </p>
        <Link to="/dashboard" className="btn-crimson mt-6 rounded-full px-6 py-2.5 text-sm font-bold text-white">
          Return to Dashboard
        </Link>
      </section>
    );
  }

  const maxDayRev = Math.max(1, ...(overview?.revenueByDay?.map((d) => d.revenueInr) || [1]));

  const pendingTokenRequestsCount = tokenRequests.filter((r) => r.status === 'pending').length;

  const tabs: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard; count?: number }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'users', label: 'Users', icon: Users, count: users.length },
    { id: 'orders', label: 'Orders', icon: Package, count: orders.length },
    { id: 'licenses', label: 'Licenses', icon: KeyRound, count: licenses.length },
    {
      id: 'osint',
      label: 'OSINT',
      icon: SearchCheck,
      count: pendingTokenRequestsCount > 0 ? pendingTokenRequestsCount : osintLogs.length,
    },
    {
      id: 'broadcasts',
      label: 'Broadcasts',
      icon: Megaphone,
      count: notifications.filter(
        (n) => n.active && (!n.expiresAt || new Date(n.expiresAt).getTime() > Date.now())
      ).length,
    },
    { id: 'coupons', label: 'Coupons', icon: Tag, count: coupons.filter((c) => c.active).length },
    {
      id: 'tickets',
      label: 'Tickets',
      icon: MessageSquareText,
      count: tickets.filter((t) => t.status === 'open').length,
    },
    { id: 'settings', label: 'Settings', icon: SlidersHorizontal },
    { id: 'audit', label: 'Audit Log', icon: Activity, count: auditLogs.length },
  ];

  const osintSuccessCount = osintLogs.filter((l) => l.status === 'success').length;
  const osintTokensSpent = osintLogs.reduce((sum, l) => sum + (l.tokensCharged || 0), 0);

  const selectedUserOrders = selectedUser
    ? orders.filter((o) => o.userId === selectedUser.id)
    : [];
  const selectedUserOsintLogs = selectedUser
    ? osintLogs.filter((l) => l.userId === selectedUser.id)
    : [];

  return (
    <section className="mx-auto max-w-7xl px-4 pt-28 pb-24 sm:px-8 sm:pt-32">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            to="/dashboard"
            className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 transition hover:text-red-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Dashboard
          </Link>
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-red-500/35 bg-red-500/15 text-red-400">
              <Shield className="h-5 w-5" />
            </span>
            <div>
              <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                Admin Console
              </h1>
              <p className="text-xs text-zinc-400">
                Manage users, orders, issued licenses, exports, and audit events
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {lastUpdatedAt && (
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1.5 font-mono text-[11px] font-medium text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
              Live · {lastUpdatedAt.toLocaleTimeString()}
            </span>
          )}
          <button
            type="button"
            onClick={() => void loadAll()}
            disabled={refreshing}
            className="inline-flex w-fit items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-zinc-200 transition hover:border-red-500/45 hover:text-white disabled:opacity-60"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', refreshing && 'animate-spin')} />
            Refresh Data
          </button>
        </div>
      </div>

      {loadError && (
        <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-red-500/35 bg-red-500/10 p-4 text-xs text-red-200">
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => void loadAll()}
            className="rounded-full border border-red-400/40 px-3 py-1 font-bold text-white hover:bg-red-500/20"
          >
            Retry
          </button>
        </div>
      )}

      {/* Database connection status banner */}
      {overview?.storageMode === 'mongodb' && (
        <div className="mt-5 flex items-center gap-3 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.08] px-4 py-3 text-xs text-emerald-200">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
          <p>
            <strong className="text-emerald-100">MongoDB Atlas connected</strong> — Users, orders,
            licenses, and audit logs are permanently synced across all serverless instances.
          </p>
        </div>
      )}
      {overview?.storageMode === 'ephemeral-tmp' && (
        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div>
            <p className="font-bold text-amber-100">Temporary serverless storage active (`/tmp`)</p>
            <p className="mt-0.5 text-amber-200/85">
              Set <code className="rounded bg-black/40 px-1.5 py-0.5 font-mono">MONGODB_URI</code>{' '}
              in Vercel Environment Variables and redeploy to switch to permanent MongoDB Atlas
              storage.
            </p>
          </div>
        </div>
      )}

      {/* Tab bar */}
      <div className="mt-6 flex flex-wrap gap-1.5 rounded-2xl border border-white/[0.08] bg-black/45 p-1.5 backdrop-blur-xl">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                'relative z-10 inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors sm:text-sm',
                active ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
              )}
            >
              {active && (
                <motion.span
                  layoutId="admin-console-tab"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 -z-10 rounded-xl bg-gradient-to-b from-red-500 to-red-600 shadow-[0_6px_20px_-6px_rgba(239,68,68,0.8)]"
                />
              )}
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
              {typeof item.count === 'number' && (
                <span className="rounded-full bg-black/30 px-1.5 py-0.5 text-[10px] font-bold">
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB CONTENT */}
      <div className="mt-6">
        {!initialLoaded && refreshing && (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.03]"
              />
            ))}
          </div>
        )}
        {/* 1. OVERVIEW */}
        {initialLoaded && tab === 'overview' && (
          <div className="space-y-6">
            {pendingTokenRequestsCount > 0 && (
              <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/[0.09] px-5 py-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-400/35 bg-amber-500/15 text-amber-300">
                    <Coins className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-amber-100">
                      {pendingTokenRequestsCount} pending OSINT token{' '}
                      {pendingTokenRequestsCount === 1 ? 'request' : 'requests'} awaiting review
                    </p>
                    <p className="text-xs text-amber-200/80">
                      Approve or reject member top-up requests from the OSINT console.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('osint')}
                  className="btn-crimson shrink-0 rounded-full px-5 py-2 text-xs font-bold text-white"
                >
                  Review Requests →
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <SpotlightCard className="p-5">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                  <TrendingUp className="h-3.5 w-3.5 text-red-400" /> Revenue
                </p>
                <p className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
                  {format(overview?.revenueInr || 0)}
                </p>
                <p className="mt-1 text-[11px] text-zinc-500">
                  {overview?.paidOrders || 0} paid · {overview?.pendingOrders || 0} pending
                </p>
              </SpotlightCard>

              <SpotlightCard className="p-5">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                  <Users className="h-3.5 w-3.5 text-red-400" /> Users
                </p>
                <p className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
                  {overview?.usersCount || 0}
                </p>
                <p className="mt-1 text-[11px] text-zinc-500">
                  {overview?.activeUsersCount || 0} active · {overview?.suspendedUsersCount || 0}{' '}
                  suspended
                </p>
              </SpotlightCard>

              <SpotlightCard className="p-5">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                  <Package className="h-3.5 w-3.5 text-red-400" /> Total Orders
                </p>
                <p className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
                  {overview?.totalOrders || 0}
                </p>
                <p className="mt-1 text-[11px] text-zinc-500">
                  {overview?.refundedOrders || 0} refunded
                </p>
              </SpotlightCard>

              <SpotlightCard className="p-5">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                  <KeyRound className="h-3.5 w-3.5 text-red-400" /> Active Licenses
                </p>
                <p className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
                  {overview?.activeLicenses || 0}
                </p>
                <p className="mt-1 text-[11px] text-zinc-500">
                  {overview?.revokedLicenses || 0} revoked
                </p>
              </SpotlightCard>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* 14-day revenue bar chart */}
              <SpotlightCard className="p-6 lg:col-span-8">
                <h2 className="text-sm font-bold text-white">14-Day Revenue (INR)</h2>
                <div className="mt-6 flex h-44 items-end gap-2">
                  {(overview?.revenueByDay || []).map((day) => {
                    const pct = Math.max(6, Math.round((day.revenueInr / maxDayRev) * 100));
                    return (
                      <div
                        key={day.date}
                        title={`${day.date}: ${format(day.revenueInr)} (${day.orders} orders)`}
                        className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                      >
                        <div className="relative flex h-full w-full items-end">
                          <div
                            className="w-full rounded-t-md bg-gradient-to-t from-red-700/80 via-red-500/85 to-rose-300/90 transition-all duration-300 group-hover:brightness-125"
                            style={{ height: `${day.revenueInr > 0 ? pct : 4}%` }}
                          />
                        </div>
                        <span className="hidden text-[9px] text-zinc-500 sm:block">
                          {day.date.slice(5)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </SpotlightCard>

              {/* Top solutions */}
              <SpotlightCard className="p-6 lg:col-span-4">
                <h2 className="text-sm font-bold text-white">Top Solutions</h2>
                <div className="mt-4 space-y-3">
                  {(overview?.topProducts || []).length === 0 ? (
                    <p className="text-xs text-zinc-500">No paid sales recorded yet.</p>
                  ) : (
                    overview?.topProducts?.slice(0, 5).map((p) => (
                      <div key={p.productSlug} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                        <div className="flex justify-between text-xs">
                          <span className="font-bold text-white">{p.productName}</span>
                          <span className="font-semibold text-red-300">{format(p.revenueInr)}</span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-zinc-500">{p.units} sold</p>
                      </div>
                    ))
                  )}
                </div>
              </SpotlightCard>
            </div>
          </div>
        )}

        {/* 2. USERS */}
        {tab === 'users' && (
          <div className="blaze-glass overflow-hidden rounded-3xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] p-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="search"
                    value={userQuery}
                    onChange={(e) => setUserQuery(e.target.value)}
                    placeholder="Search name or email..."
                    className="rounded-full border border-white/10 bg-black/40 py-1.5 pr-4 pl-9 text-xs text-white outline-none focus:border-red-500/60"
                  />
                </div>
                <select
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                  className="rounded-full border border-white/10 bg-black/60 px-3 py-1.5 text-xs text-zinc-200 outline-none"
                >
                  <option value="all">All Roles</option>
                  <option value="admin">Admin</option>
                  <option value="user">User</option>
                </select>
                <select
                  value={userStatusFilter}
                  onChange={(e) => setUserStatusFilter(e.target.value)}
                  className="rounded-full border border-white/10 bg-black/60 px-3 py-1.5 text-xs text-zinc-200 outline-none"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>
              <a
                href={api.admin.exportUrl('users')}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold text-zinc-200 transition hover:border-red-500/45 hover:text-white"
              >
                <Download className="h-3.5 w-3.5" /> Export CSV
              </a>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead className="border-b border-white/[0.06] bg-white/[0.02] text-[10.5px] tracking-wider text-zinc-400 uppercase">
                  <tr>
                    <th className="px-5 py-3">User</th>
                    <th className="px-4 py-3">Provider</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Tokens</th>
                    <th className="px-4 py-3">Orders</th>
                    <th className="px-4 py-3">Spent</th>
                    <th className="px-4 py-3">Joined</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {filteredUsers.map((u) => (
                    <tr key={u.id} className="transition hover:bg-white/[0.025]">
                      <td className="px-5 py-3.5">
                        <button
                          type="button"
                          onClick={() => setSelectedUser(u)}
                          className="text-left hover:text-red-300"
                        >
                          <p className="font-bold text-white">{u.name}</p>
                          <p className="text-[11px] text-zinc-400">{u.email}</p>
                        </button>
                      </td>
                      <td className="px-4 py-3.5 capitalize text-zinc-300">
                        {u.oauthProvider || 'Email'}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 text-[10px] font-bold uppercase',
                            u.role === 'admin'
                              ? 'bg-red-500/20 text-red-300 ring-1 ring-red-500/40'
                              : 'bg-white/[0.06] text-zinc-300'
                          )}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 text-[10px] font-bold uppercase',
                            u.status === 'active'
                              ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/35'
                              : 'bg-red-500/15 text-red-300 ring-1 ring-red-500/35'
                          )}
                        >
                          {u.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center gap-1 font-mono font-bold text-red-200 tabular-nums">
                          <Coins className="h-3 w-3 text-red-400" />
                          {u.osintTokens ?? 0}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-zinc-200">{u.ordersCount}</td>
                      <td className="px-4 py-3.5 font-bold text-white">
                        {format(u.totalSpentInr)}
                      </td>
                      <td className="px-4 py-3.5 text-zinc-400">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setBroadcastPresetUserId(u.id);
                              setTab('broadcasts');
                            }}
                            title={`Send personal message or pop-up to ${u.name}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] font-semibold text-zinc-200 transition hover:border-red-500/45 hover:bg-red-500/14 hover:text-white"
                          >
                            <MessageSquarePlus className="h-3 w-3 text-red-400" />
                            Notify
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedUser(u)}
                            className="rounded-lg border border-white/10 px-2.5 py-1 text-[11px] font-semibold text-zinc-200 hover:border-white/25"
                          >
                            View
                          </button>
                          {u.id !== user.id && (
                            <button
                              type="button"
                              disabled={savingId === u.id}
                              onClick={() =>
                                void handleUserPatch(u, {
                                  status: u.status === 'active' ? 'suspended' : 'active',
                                })
                              }
                              className="rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-[11px] font-semibold text-red-300 hover:bg-red-500/20 disabled:opacity-50"
                            >
                              {u.status === 'active' ? 'Suspend' : 'Activate'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredUsers.length === 0 && (
                    <tr>
                      <td colSpan={9} className="px-5 py-10 text-center text-zinc-500">
                        No users match your filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. ORDERS */}
        {tab === 'orders' && (
          <div className="blaze-glass overflow-hidden rounded-3xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] p-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="search"
                    value={orderQuery}
                    onChange={(e) => setOrderQuery(e.target.value)}
                    placeholder="Order #, email, product..."
                    className="rounded-full border border-white/10 bg-black/40 py-1.5 pr-4 pl-9 text-xs text-white outline-none focus:border-red-500/60"
                  />
                </div>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="rounded-full border border-white/10 bg-black/60 px-3 py-1.5 text-xs text-zinc-200 outline-none"
                >
                  <option value="all">All Status</option>
                  <option value="paid">Paid</option>
                  <option value="pending">Pending</option>
                  <option value="refunded">Refunded</option>
                  <option value="cancelled">Cancelled</option>
                </select>
                <select
                  value={orderProviderFilter}
                  onChange={(e) => setOrderProviderFilter(e.target.value)}
                  className="rounded-full border border-white/10 bg-black/60 px-3 py-1.5 text-xs text-zinc-200 outline-none"
                >
                  <option value="all">All Providers</option>
                  <option value="sandbox">Sandbox</option>
                  <option value="razorpay">Razorpay</option>
                </select>
              </div>
              <a
                href={api.admin.exportUrl('orders')}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold text-zinc-200 transition hover:border-red-500/45 hover:text-white"
              >
                <Download className="h-3.5 w-3.5" /> Export CSV
              </a>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-xs">
                <thead className="border-b border-white/[0.06] bg-white/[0.02] text-[10.5px] tracking-wider text-zinc-400 uppercase">
                  <tr>
                    <th className="px-5 py-3">Order #</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Items</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Provider</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-5 py-3 text-right">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {filteredOrders.map((o) => (
                    <tr key={o.id} className="transition hover:bg-white/[0.025]">
                      <td className="px-5 py-3.5 font-mono font-bold text-red-300">
                        {o.orderNumber}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-white">{o.userName}</p>
                        <p className="text-[11px] text-zinc-400">{o.userEmail}</p>
                      </td>
                      <td className="px-4 py-3.5 text-zinc-300">
                        {o.items.map((i) => `${i.productName} (${i.planLabel})`).join(', ')}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-white">{format(o.totalInr)}</td>
                      <td className="px-4 py-3.5 capitalize text-zinc-400">{o.paymentProvider}</td>
                      <td className="px-4 py-3.5">
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 text-[10px] font-bold uppercase',
                            ORDER_STATUS_STYLES[o.status] || ORDER_STATUS_STYLES.pending
                          )}
                        >
                          {o.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-zinc-400">
                        {new Date(o.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(o)}
                          className="rounded-lg border border-white/10 px-3 py-1 text-[11px] font-semibold text-zinc-200 hover:border-red-500/45 hover:text-white"
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredOrders.length === 0 && (
                    <tr>
                      <td colSpan={8} className="px-5 py-10 text-center text-zinc-500">
                        No orders match your filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 4. LICENSES */}
        {tab === 'licenses' && (
          <div className="blaze-glass overflow-hidden rounded-3xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] p-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="search"
                    value={licenseQuery}
                    onChange={(e) => setLicenseQuery(e.target.value)}
                    placeholder="License key, email, order #..."
                    className="rounded-full border border-white/10 bg-black/40 py-1.5 pr-4 pl-9 text-xs text-white outline-none focus:border-red-500/60"
                  />
                </div>
                <select
                  value={licenseStatusFilter}
                  onChange={(e) => setLicenseStatusFilter(e.target.value)}
                  className="rounded-full border border-white/10 bg-black/60 px-3 py-1.5 text-xs text-zinc-200 outline-none"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="revoked">Revoked</option>
                </select>
              </div>
              <a
                href={api.admin.exportUrl('licenses')}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold text-zinc-200 transition hover:border-red-500/45 hover:text-white"
              >
                <Download className="h-3.5 w-3.5" /> Export CSV
              </a>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-xs">
                <thead className="border-b border-white/[0.06] bg-white/[0.02] text-[10.5px] tracking-wider text-zinc-400 uppercase">
                  <tr>
                    <th className="px-5 py-3">License Key</th>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Owner</th>
                    <th className="px-4 py-3">Order #</th>
                    <th className="px-4 py-3">Expires</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {filteredLicenses.map((lic) => (
                    <tr key={lic.id} className="transition hover:bg-white/[0.025]">
                      <td className="px-5 py-3.5">
                        <div className="inline-flex items-center gap-2 font-mono font-bold text-red-300">
                          <span>{lic.key}</span>
                          <button
                            type="button"
                            onClick={() => void copyText(lic.key)}
                            className="text-zinc-500 hover:text-white"
                            aria-label={`Copy ${lic.key}`}
                          >
                            {copiedKey === lic.key ? (
                              <Check className="h-3.5 w-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-zinc-200">
                        {lic.productName} · {lic.planLabel}
                      </td>
                      <td className="px-4 py-3.5 text-zinc-400">{lic.userEmail}</td>
                      <td className="px-4 py-3.5 font-mono text-zinc-300">{lic.orderNumber}</td>
                      <td className="px-4 py-3.5 text-zinc-400">
                        {lic.expiresAt ? new Date(lic.expiresAt).toLocaleDateString() : 'Lifetime'}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 text-[10px] font-bold uppercase',
                            lic.status === 'active'
                              ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/35'
                              : 'bg-red-500/15 text-red-300 ring-1 ring-red-500/35'
                          )}
                        >
                          {lic.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          disabled={savingId === lic.id}
                          onClick={() => void handleLicenseToggle(lic)}
                          className="rounded-lg border border-white/10 px-2.5 py-1 text-[11px] font-semibold text-zinc-200 hover:border-red-500/45 disabled:opacity-50"
                        >
                          {lic.status === 'active' ? 'Revoke' : 'Reactivate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredLicenses.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-5 py-10 text-center text-zinc-500">
                        No licenses match your filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 5. OSINT HEALTH & SEARCH LOGS */}
        {tab === 'osint' && (
          <div className="space-y-6">
            {/* Live API Health Card */}
            <div className="blaze-glass flex flex-col justify-between gap-4 rounded-3xl p-5 sm:flex-row sm:items-center sm:p-6">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={cn(
                      'inline-flex h-2.5 w-2.5 rounded-full',
                      osintHealth?.ok
                        ? 'bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.9)]'
                        : osintHealth
                          ? 'bg-red-500 shadow-[0_0_12px_rgba(239,68,68,0.9)]'
                          : 'bg-zinc-500'
                    )}
                  />
                  <h2 className="font-display text-base font-bold text-white">
                    Vehicle OSINT API Status
                  </h2>
                  <span
                    className={cn(
                      'rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase',
                      osintHealth?.ok
                        ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/35'
                        : osintHealth
                          ? 'bg-red-500/15 text-red-300 ring-1 ring-red-500/35'
                          : 'bg-white/[0.06] text-zinc-400'
                    )}
                  >
                    {checkingOsintHealth
                      ? 'Checking…'
                      : osintHealth
                        ? osintHealth.ok
                          ? 'Online'
                          : osintHealth.status
                        : 'Pending'}
                  </span>
                </div>

                <p className="font-mono text-[11px] text-zinc-400">
                  {osintHealth ? (
                    <>
                      {osintHealth.host || 'Unconfigured'}
                      {osintHealth.httpStatus != null && ` · HTTP ${osintHealth.httpStatus}`}
                      {osintHealth.latencyMs != null && ` · ${osintHealth.latencyMs}ms`}
                      {osintHealth.hasJson ? ' · JSON OK' : ''}
                      {osintHealth.hasCarInfo ? ' · car_info OK' : ''}
                      {` · Checked ${new Date(osintHealth.checkedAt).toLocaleTimeString()}`}
                    </>
                  ) : (
                    'Run a live probe to verify upstream reachability, latency, and JSON schema.'
                  )}
                </p>

                {osintHealth?.error && (
                  <p className="text-xs text-red-300">{osintHealth.error}</p>
                )}
              </div>

              <button
                type="button"
                disabled={checkingOsintHealth}
                onClick={() => void runOsintHealthCheck()}
                className="btn-crimson inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-5 py-2 text-xs font-bold text-white disabled:opacity-60"
              >
                <RefreshCw className={cn('h-3.5 w-3.5', checkingOsintHealth && 'animate-spin')} />
                {checkingOsintHealth ? 'Testing…' : 'Test API Now'}
              </button>
            </div>

            {/* KPIs */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <SpotlightCard className="p-5">
                <p className="text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                  Total Searches
                </p>
                <p className="mt-2 font-display text-3xl font-extrabold text-white tabular-nums">
                  {osintLogs.length}
                </p>
              </SpotlightCard>
              <SpotlightCard className="p-5">
                <p className="text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                  Successful Records
                </p>
                <p className="mt-2 font-display text-3xl font-extrabold text-emerald-400 tabular-nums">
                  {osintSuccessCount}
                </p>
              </SpotlightCard>
              <SpotlightCard className="p-5">
                <p className="text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                  Tokens Consumed
                </p>
                <p className="mt-2 font-display text-3xl font-extrabold text-white tabular-nums">
                  {osintTokensSpent}
                </p>
              </SpotlightCard>
            </div>

            {/* Pending & Recent Token Requests Queue */}
            <div className="blaze-glass overflow-hidden rounded-3xl">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
                <div className="flex items-center gap-2.5">
                  <Coins className="h-4 w-4 text-red-400" />
                  <h2 className="text-sm font-bold text-white">Token Purchase Requests</h2>
                  {pendingTokenRequestsCount > 0 && (
                    <span className="rounded-full bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300 ring-1 ring-amber-500/40">
                      {pendingTokenRequestsCount} pending
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-[11px] text-zinc-500">
                    {tokenRequests.length} total
                  </span>
                  <a
                    href={api.admin.exportUrl('token-requests')}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 text-[11px] font-semibold text-zinc-200 transition hover:border-red-500/45 hover:text-white"
                  >
                    <Download className="h-3 w-3" /> Export CSV
                  </a>
                </div>
              </div>

              {tokenRequests.length === 0 ? (
                <p className="px-5 py-8 text-center text-xs text-zinc-500">
                  No token requests yet. When users run out of tokens, their requests appear here.
                </p>
              ) : (
                <div className="divide-y divide-white/[0.05]">
                  {tokenRequests.slice(0, 20).map((reqItem) => (
                    <div
                      key={reqItem.id}
                      className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-white">{reqItem.userName}</span>
                          <span className="text-xs text-zinc-400">{reqItem.userEmail}</span>
                          <span className="rounded-full border border-red-500/35 bg-red-500/14 px-2 py-0.5 font-mono text-[10px] font-bold text-red-200 tabular-nums">
                            {reqItem.requestedTokens} tokens
                          </span>
                          {reqItem.reminderCount > 0 && reqItem.status === 'pending' && (
                            <span className="rounded-full bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                              Reminded {reqItem.reminderCount}×
                            </span>
                          )}
                        </div>
                        {(reqItem.note || reqItem.contactHandle) && (
                          <p className="text-xs text-zinc-300">
                            {reqItem.contactHandle && (
                              <span className="mr-2 font-mono text-[11px] text-zinc-400">
                                [{reqItem.contactHandle}]
                              </span>
                            )}
                            {reqItem.note}
                          </p>
                        )}
                        <p className="font-mono text-[10px] text-zinc-500">
                          {new Date(reqItem.createdAt).toLocaleString()}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {reqItem.status === 'pending' ? (
                          <>
                            <button
                              type="button"
                              disabled={savingId === reqItem.id}
                              onClick={() => void handleResolveTokenRequest(reqItem, 'approve')}
                              className="btn-crimson rounded-xl px-3.5 py-1.5 text-xs font-bold text-white disabled:opacity-50"
                            >
                              Approve +{reqItem.requestedTokens}
                            </button>
                            <button
                              type="button"
                              disabled={savingId === reqItem.id}
                              onClick={() => void handleResolveTokenRequest(reqItem, 'reject')}
                              className="rounded-xl border border-white/12 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:border-red-500/45 hover:text-red-200 disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </>
                        ) : (
                          <span
                            className={cn(
                              'rounded-full px-2.5 py-1 text-[10px] font-bold uppercase',
                              reqItem.status === 'approved'
                                ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/35'
                                : 'bg-red-500/15 text-red-300 ring-1 ring-red-500/35'
                            )}
                          >
                            {reqItem.status}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Search & Filter History Table */}
            <div className="blaze-glass overflow-hidden rounded-3xl">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] p-4 sm:p-5">
                <div className="flex flex-1 flex-wrap items-center gap-2.5">
                  <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                    <input
                      type="text"
                      value={osintQuery}
                      onChange={(e) => setOsintQuery(e.target.value)}
                      placeholder="Search user, email, plate, vehicle, owner…"
                      className="w-full rounded-full border border-white/10 bg-black/45 py-2 pr-3 pl-9 text-xs text-white placeholder-zinc-500 focus:border-red-500/50 focus:outline-none"
                    />
                  </div>
                  <select
                    value={osintStatusFilter}
                    onChange={(e) => setOsintStatusFilter(e.target.value)}
                    className="rounded-full border border-white/10 bg-black/55 px-3 py-2 text-xs text-zinc-200 focus:border-red-500/50 focus:outline-none"
                  >
                    <option value="all">All Status</option>
                    <option value="success">Success</option>
                    <option value="not_found">Not Found</option>
                    <option value="error">Error</option>
                  </select>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-[11px] text-zinc-400">
                    {filteredOsintLogs.length} entries
                  </span>
                  <a
                    href={api.admin.exportUrl('osint')}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold text-zinc-200 transition hover:border-red-500/45 hover:text-white"
                  >
                    <Download className="h-3.5 w-3.5" /> Export CSV
                  </a>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] text-left text-xs">
                  <thead className="border-b border-white/[0.06] bg-white/[0.02] text-[10.5px] tracking-wider text-zinc-400 uppercase">
                    <tr>
                      <th className="px-5 py-3">User</th>
                      <th className="px-4 py-3">Vehicle Plate</th>
                      <th className="px-4 py-3">Vehicle / Owner</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Tokens</th>
                      <th className="px-4 py-3">Latency</th>
                      <th className="px-5 py-3 text-right">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {filteredOsintLogs.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-5 py-10 text-center text-xs text-zinc-500">
                          No OSINT searches match this filter yet.
                        </td>
                      </tr>
                    ) : (
                      filteredOsintLogs.map((l) => (
                        <tr key={l.id} className="transition hover:bg-white/[0.025]">
                          <td className="px-5 py-3.5">
                            <p className="font-bold text-white">{l.userName}</p>
                            <p className="text-[11px] text-zinc-400">{l.userEmail}</p>
                          </td>
                          <td className="px-4 py-3.5 font-mono font-bold tracking-wider text-white">
                            {l.query}
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="capitalize text-zinc-200">{l.vehicleTitle || '—'}</p>
                            <p className="text-[11px] text-zinc-500">
                              {l.ownerName || l.note || '—'}
                            </p>
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={cn(
                                'rounded-full px-2 py-0.5 text-[10px] font-bold uppercase',
                                l.status === 'success'
                                  ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/35'
                                  : l.status === 'not_found'
                                    ? 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/35'
                                    : 'bg-red-500/15 text-red-300 ring-1 ring-red-500/35'
                              )}
                            >
                              {l.status === 'not_found' ? 'Not Found' : l.status}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 font-mono text-zinc-200 tabular-nums">
                            {l.tokensCharged > 0 ? `-${l.tokensCharged}` : '0'}{' '}
                            <span className="text-[10px] text-zinc-500">
                              (bal {l.remainingTokens})
                            </span>
                          </td>
                          <td className="px-4 py-3.5 font-mono text-zinc-400 tabular-nums">
                            {l.latencyMs != null ? `${l.latencyMs}ms` : '—'}
                            {l.cached ? ' · KV' : ''}
                          </td>
                          <td className="px-5 py-3.5 text-right font-mono text-[10.5px] text-zinc-500">
                            {new Date(l.createdAt).toLocaleString()}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 5b. BROADCASTS, POP-UPS & PERSONAL NOTIFICATIONS */}
        {tab === 'broadcasts' && (
          <AdminBroadcastsTab
            users={users}
            notifications={notifications}
            setNotifications={setNotifications}
            presetTargetUserId={broadcastPresetUserId}
            onPresetConsumed={() => setBroadcastPresetUserId(null)}
            onRefreshAll={loadAll}
          />
        )}

        {/* 5c. COUPONS, TICKETS & SITE SETTINGS */}
        {tab === 'coupons' && <AdminCouponsTab coupons={coupons} setCoupons={setCoupons} />}
        {tab === 'tickets' && <AdminTicketsTab tickets={tickets} setTickets={setTickets} />}
        {tab === 'settings' && (
          <AdminSettingsTab settings={siteSettings} setSettings={setSiteSettings} />
        )}

        {/* 6. AUDIT LOG */}
        {tab === 'audit' && (
          <div className="blaze-glass rounded-3xl p-5 sm:p-6">
            <h2 className="text-sm font-bold text-white">Security &amp; Management Audit Log</h2>
            <div className="mt-4 space-y-2.5">
              {auditLogs.length === 0 ? (
                <p className="py-8 text-center text-xs text-zinc-500">No audit entries yet.</p>
              ) : (
                auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-col justify-between gap-2 rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="text-xs font-semibold text-white">{log.summary}</p>
                      <p className="mt-0.5 font-mono text-[10.5px] text-zinc-500">
                        {log.action} · by {log.actorEmail}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[10.5px] text-zinc-500">
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* USER DETAIL & ORDER MODALS (portaled to document.body above navbar & any card stack) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <>
            <AnimatePresence>
              {selectedUser && (
                <div
                  className="fixed inset-0 z-[900] flex items-center justify-center p-4 sm:p-6"
                  role="dialog"
                  aria-modal="true"
                >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedUser(null)}
              className="absolute inset-0 bg-black/75 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              data-lenis-prevent
              className="ax-modal-scroll relative z-10 max-h-[86vh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-3xl border border-white/12 bg-[#120507]/96 p-6 shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
              <h3 className="font-display text-xl font-bold text-white">{selectedUser.name}</h3>
              <p className="text-xs text-zinc-400">{selectedUser.email}</p>

              <div className="mt-4 grid grid-cols-2 gap-2.5 text-center sm:grid-cols-4">
                <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
                  <p className="text-[10px] text-zinc-500 uppercase">Orders</p>
                  <p className="mt-1 font-bold text-white">{selectedUser.ordersCount}</p>
                </div>
                <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
                  <p className="text-[10px] text-zinc-500 uppercase">Spent</p>
                  <p className="mt-1 font-bold text-white">{format(selectedUser.totalSpentInr)}</p>
                </div>
                <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
                  <p className="text-[10px] text-zinc-500 uppercase">Licenses</p>
                  <p className="mt-1 font-bold text-white">{selectedUser.licensesCount}</p>
                </div>
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3">
                  <p className="text-[10px] text-red-300 uppercase">OSINT Tokens</p>
                  <p className="mt-1 font-mono font-bold text-white tabular-nums">
                    {selectedUser.osintTokens ?? 0}
                  </p>
                </div>
              </div>

              {/* OSINT Token Wallet Controls */}
              <div className="mt-4 rounded-2xl border border-white/[0.09] bg-black/40 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-zinc-200 uppercase">
                    <Coins className="h-3.5 w-3.5 text-red-400" />
                    OSINT Token Wallet
                  </p>
                  <span className="font-mono text-[10px] text-zinc-500 uppercase">
                    10 tokens / lookup
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {[10, 50, 100, 500].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      disabled={savingId === selectedUser.id}
                      onClick={() => void handleAdjustTokens(selectedUser, amt, 'Quick admin grant')}
                      className="rounded-lg border border-red-500/30 bg-red-500/12 px-3 py-1 font-mono text-[11px] font-bold text-red-200 transition hover:border-red-400 hover:bg-red-500/24 disabled:opacity-50"
                    >
                      +{amt}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={savingId === selectedUser.id || (selectedUser.osintTokens ?? 0) < 10}
                    onClick={() => void handleAdjustTokens(selectedUser, -10, 'Admin deduction')}
                    className="rounded-lg border border-white/12 bg-white/[0.04] px-3 py-1 font-mono text-[11px] font-bold text-zinc-300 transition hover:border-white/25 hover:text-white disabled:opacity-40"
                  >
                    -10
                  </button>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const parsedDelta = Number.parseInt(tokenDeltaDraft.trim(), 10);
                    void handleAdjustTokens(selectedUser, parsedDelta, tokenNoteDraft.trim());
                  }}
                  className="mt-3 flex flex-col gap-2 sm:flex-row"
                >
                  <input
                    type="number"
                    step={1}
                    value={tokenDeltaDraft}
                    onChange={(e) => setTokenDeltaDraft(e.target.value)}
                    placeholder="e.g. 50 or -20"
                    className="w-full rounded-xl border border-white/10 bg-black/55 px-3 py-2 font-mono text-xs text-white placeholder-zinc-500 focus:border-red-500/50 focus:outline-none sm:w-28"
                  />
                  <input
                    type="text"
                    value={tokenNoteDraft}
                    onChange={(e) => setTokenNoteDraft(e.target.value)}
                    placeholder="Reason note (optional)"
                    maxLength={160}
                    className="flex-1 rounded-xl border border-white/10 bg-black/55 px-3 py-2 text-xs text-white placeholder-zinc-500 focus:border-red-500/50 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={savingId === selectedUser.id}
                    className="btn-crimson shrink-0 rounded-xl px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                  >
                    Apply
                  </button>
                </form>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const id = selectedUser.id;
                    setSelectedUser(null);
                    setBroadcastPresetUserId(id);
                    setTab('broadcasts');
                  }}
                  className="btn-crimson inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold text-white"
                >
                  <MessageSquarePlus className="h-3.5 w-3.5" />
                  Send Personal Message / Pop-Up
                </button>
              </div>

              {selectedUser.id !== user.id && (
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void handleUserPatch(selectedUser, {
                        role: selectedUser.role === 'admin' ? 'user' : 'admin',
                      })
                    }
                    className="rounded-full border border-white/12 bg-white/[0.05] px-4 py-1.5 text-xs font-semibold text-zinc-200 hover:border-red-500/45"
                  >
                    {selectedUser.role === 'admin' ? 'Demote to User' : 'Promote to Admin'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void handleUserPatch(selectedUser, {
                        status: selectedUser.status === 'active' ? 'suspended' : 'active',
                      })
                    }
                    className="rounded-full border border-red-500/35 bg-red-500/12 px-4 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500/20"
                  >
                    {selectedUser.status === 'active' ? 'Suspend Account' : 'Reactivate Account'}
                  </button>
                </div>
              )}

              <h4 className="mt-6 text-xs font-bold tracking-wider text-zinc-400 uppercase">
                Purchase History
              </h4>
              <div className="mt-2.5 space-y-2">
                {selectedUserOrders.length === 0 ? (
                  <p className="text-xs text-zinc-500">No purchases yet.</p>
                ) : (
                  selectedUserOrders.map((o) => (
                    <div
                      key={o.id}
                      className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.025] px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-mono font-bold text-red-300">{o.orderNumber}</p>
                        <p className="text-[11px] text-zinc-400">
                          {o.items.map((i) => i.productName).join(', ')}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-white">{format(o.totalInr)}</p>
                        <p className="text-[10px] uppercase text-zinc-400">{o.status}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <h4 className="mt-6 text-xs font-bold tracking-wider text-zinc-400 uppercase">
                OSINT Search History ({selectedUserOsintLogs.length})
              </h4>
              <div className="mt-2.5 space-y-2">
                {selectedUserOsintLogs.length === 0 ? (
                  <p className="text-xs text-zinc-500">No vehicle searches yet.</p>
                ) : (
                  selectedUserOsintLogs.slice(0, 20).map((l) => (
                    <div
                      key={l.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-mono font-bold tracking-wider text-white">{l.query}</p>
                        <p className="truncate text-[11px] text-zinc-400">
                          {l.vehicleTitle || l.note || l.status}
                          {l.ownerName ? ` · ${l.ownerName}` : ''}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p
                          className={cn(
                            'text-[10px] font-bold uppercase',
                            l.status === 'success' ? 'text-emerald-300' : 'text-red-300'
                          )}
                        >
                          {l.status === 'success' ? `-${l.tokensCharged} tok` : l.status}
                        </p>
                        <p className="font-mono text-[10px] text-zinc-500">
                          {new Date(l.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ORDER MANAGE MODAL */}
      <AnimatePresence>
        {selectedOrder && (
          <div className="fixed inset-0 z-[900] flex items-center justify-center p-4 sm:p-6" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedOrder(null)}
              className="absolute inset-0 bg-black/75 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              data-lenis-prevent
              className="ax-modal-scroll relative z-10 max-h-[86vh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-3xl border border-white/12 bg-[#120507]/96 p-6 shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
              <p className="font-mono text-xs text-red-400">{selectedOrder.orderNumber}</p>
              <h3 className="mt-0.5 font-display text-xl font-bold text-white">
                {selectedOrder.userName} · {format(selectedOrder.totalInr)}
              </h3>
              <p className="text-xs text-zinc-400">{selectedOrder.userEmail}</p>

              <div className="mt-4">
                <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                  Order Status
                </label>
                <div className="flex flex-wrap gap-2">
                  {(['paid', 'pending', 'refunded', 'cancelled'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={savingId === selectedOrder.id}
                      onClick={() => void handleOrderPatch(selectedOrder, { status: st })}
                      className={cn(
                        'rounded-full px-3.5 py-1.5 text-xs font-bold uppercase transition',
                        selectedOrder.status === st
                          ? 'bg-red-500 text-white'
                          : 'border border-white/12 bg-white/[0.04] text-zinc-300 hover:border-white/25'
                      )}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4">
                <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                  Internal Staff Notes
                </label>
                <textarea
                  rows={3}
                  value={orderNotesDraft}
                  onChange={(e) => setOrderNotesDraft(e.target.value)}
                  placeholder="Add verification notes, refund reference, or delivery info..."
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white outline-none focus:border-red-500/60"
                />
                <button
                  type="button"
                  disabled={savingId === selectedOrder.id}
                  onClick={() => void handleOrderPatch(selectedOrder, { notes: orderNotesDraft })}
                  className="btn-crimson mt-2 rounded-full px-4 py-1.5 text-xs font-bold text-white"
                >
                  Save Notes
                </button>
              </div>

              {selectedOrder.licenses.length > 0 && (
                <div className="mt-5">
                  <p className="text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
                    Issued License Keys
                  </p>
                  <div className="mt-2 space-y-2">
                    {selectedOrder.licenses.map((lic) => (
                      <div
                        key={lic.id}
                        className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-black/40 px-3 py-2"
                      >
                        <span className="font-mono text-xs font-bold text-red-300">{lic.key}</span>
                        <span className="text-[10px] uppercase text-zinc-400">{lic.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
          </>,
          document.body
        )}
    </section>
  );
}
