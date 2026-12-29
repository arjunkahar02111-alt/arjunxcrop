import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  Bell,
  Eye,
  Loader2,
  Megaphone,
  Pause,
  Play,
  Send,
  Sparkles,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import {
  api,
  type ApiAdminNotificationRow,
  type ApiAdminUserRow,
  type NotificationDisplayType,
  type NotificationTone,
} from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { useNotifications } from '../../context/NotificationContext';
import { SpotlightCard } from '../effects/SpotlightCard';
import {
  DISPLAY_TYPE_LABELS,
  formatRelativeTime,
  TONE_STYLES,
} from '../ui/notificationMeta';
import { cn } from '../../utils/format';

const QUICK_LINKS = [
  { label: 'Store', url: '/products', cta: 'Explore Solutions' },
  { label: 'OSINT', url: '/osint#vehicle-lookup', cta: 'Open OSINT' },
  { label: 'Dashboard', url: '/dashboard', cta: 'Open Dashboard' },
  { label: 'Discord', url: 'https://discord.gg/8JU9tYx7mN', cta: 'Join Discord' },
];

const EXPIRY_OPTIONS = [
  { label: 'Never', hours: 0 },
  { label: '1h', hours: 1 },
  { label: '6h', hours: 6 },
  { label: '24h', hours: 24 },
  { label: '3d', hours: 72 },
  { label: '7d', hours: 168 },
];

interface AdminBroadcastsTabProps {
  users: ApiAdminUserRow[];
  notifications: ApiAdminNotificationRow[];
  setNotifications: React.Dispatch<React.SetStateAction<ApiAdminNotificationRow[]>>;
  presetTargetUserId: string | null;
  onPresetConsumed: () => void;
  onRefreshAll: () => Promise<void>;
}

export function AdminBroadcastsTab({
  users,
  notifications,
  setNotifications,
  presetTargetUserId,
  onPresetConsumed,
  onRefreshAll,
}: AdminBroadcastsTabProps) {
  const { showToast } = useToast();
  const { refresh: refreshLiveNotifications } = useNotifications();

  const [targetScope, setTargetScope] = useState<'all' | 'user'>('all');
  const [targetUserId, setTargetUserId] = useState<string>('');
  const [userSearch, setUserSearch] = useState('');
  const [displayType, setDisplayType] = useState<NotificationDisplayType>('popup');
  const [tone, setTone] = useState<NotificationTone>('promo');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [ctaLabel, setCtaLabel] = useState('');
  const [ctaUrl, setCtaUrl] = useState('');
  const [expiresInHours, setExpiresInHours] = useState<number>(0);

  const [sending, setSending] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [scopeFilter, setScopeFilter] = useState<'all' | 'broadcast' | 'personal'>('all');

  useEffect(() => {
    if (!presetTargetUserId) return;
    setTargetScope('user');
    setTargetUserId(presetTargetUserId);
    setDisplayType('popup');
    setTone('info');
    onPresetConsumed();
  }, [presetTargetUserId, onPresetConsumed]);

  const matchingUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users
      .filter((u) => !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))
      .slice(0, 60);
  }, [users, userSearch]);

  const selectedRecipient = useMemo(
    () => users.find((u) => u.id === targetUserId) || null,
    [users, targetUserId]
  );

  const stats = useMemo(() => {
    const nowMs = Date.now();
    const activeCount = notifications.filter(
      (n) => n.active && (!n.expiresAt || new Date(n.expiresAt).getTime() > nowMs)
    ).length;
    const personalCount = notifications.filter((n) => n.targetScope === 'user').length;
    const totalReads = notifications.reduce((sum, n) => sum + (n.readCount || 0), 0);
    return { total: notifications.length, activeCount, personalCount, totalReads };
  }, [notifications]);

  const filteredList = useMemo(() => {
    return notifications.filter((n) => {
      if (scopeFilter === 'broadcast' && n.targetScope !== 'all') return false;
      if (scopeFilter === 'personal' && n.targetScope !== 'user') return false;
      return true;
    });
  }, [notifications, scopeFilter]);

  const previewStyle = TONE_STYLES[tone];
  const PreviewIcon = previewStyle.icon;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      showToast({
        title: 'Missing content',
        description: 'Enter both a title and a message before sending.',
        variant: 'error',
      });
      return;
    }
    if (targetScope === 'user' && !targetUserId) {
      showToast({
        title: 'Select a recipient',
        description: 'Pick an individual user for a personal notification.',
        variant: 'error',
      });
      return;
    }

    setSending(true);
    try {
      const res = await api.admin.createNotification({
        title: title.trim(),
        message: message.trim(),
        tone,
        displayType,
        targetScope,
        targetUserId: targetScope === 'user' ? targetUserId : null,
        ctaLabel: ctaLabel.trim(),
        ctaUrl: ctaUrl.trim(),
        expiresInHours: expiresInHours > 0 ? expiresInHours : null,
      });
      setNotifications((prev) => [res.notification, ...prev]);
      setTitle('');
      setMessage('');
      setCtaLabel('');
      setCtaUrl('');
      setExpiresInHours(0);
      showToast({
        title: targetScope === 'user' ? 'Personal message sent' : 'Broadcast launched live',
        description:
          targetScope === 'user'
            ? `Delivered to ${res.notification.targetUserEmail} (${DISPLAY_TYPE_LABELS[displayType]})`
            : `Live for all users (${DISPLAY_TYPE_LABELS[displayType]})`,
        variant: 'success',
      });
      void refreshLiveNotifications();
      void onRefreshAll();
    } catch (err) {
      showToast({
        title: 'Send failed',
        description: err instanceof Error ? err.message : 'Unable to send notification.',
        variant: 'error',
      });
    } finally {
      setSending(false);
    }
  };

  const handleToggleActive = async (item: ApiAdminNotificationRow) => {
    setBusyId(item.id);
    try {
      const res = await api.admin.updateNotification(item.id, { active: !item.active });
      setNotifications((prev) => prev.map((n) => (n.id === item.id ? res.notification : n)));
      showToast({
        title: res.notification.active ? 'Notification resumed' : 'Notification paused',
        description: item.title,
        variant: 'info',
      });
      void refreshLiveNotifications();
    } catch (err) {
      showToast({
        title: 'Update failed',
        description: err instanceof Error ? err.message : 'Could not update status.',
        variant: 'error',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: ApiAdminNotificationRow) => {
    setBusyId(item.id);
    try {
      await api.admin.deleteNotification(item.id);
      setNotifications((prev) => prev.filter((n) => n.id !== item.id));
      showToast({ title: 'Notification deleted', description: item.title, variant: 'info' });
      void refreshLiveNotifications();
    } catch (err) {
      showToast({
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Could not delete notification.',
        variant: 'error',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <SpotlightCard className="p-5">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
            <Megaphone className="h-3.5 w-3.5 text-red-400" /> Total Sent
          </p>
          <p className="mt-2 font-display text-3xl font-extrabold text-white tabular-nums">
            {stats.total}
          </p>
        </SpotlightCard>
        <SpotlightCard className="p-5">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
            <Sparkles className="h-3.5 w-3.5 text-emerald-400" /> Active Live
          </p>
          <p className="mt-2 font-display text-3xl font-extrabold text-emerald-400 tabular-nums">
            {stats.activeCount}
          </p>
        </SpotlightCard>
        <SpotlightCard className="p-5">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
            <User className="h-3.5 w-3.5 text-red-400" /> Personal DMs
          </p>
          <p className="mt-2 font-display text-3xl font-extrabold text-white tabular-nums">
            {stats.personalCount}
          </p>
        </SpotlightCard>
        <SpotlightCard className="p-5">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
            <Eye className="h-3.5 w-3.5 text-red-400" /> Total Reads
          </p>
          <p className="mt-2 font-display text-3xl font-extrabold text-white tabular-nums">
            {stats.totalReads}
          </p>
        </SpotlightCard>
      </div>

      {/* Composer + Live Preview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="blaze-glass space-y-5 rounded-3xl p-6 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] pb-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-red-500/35 bg-red-500/14 text-red-400">
                <Megaphone className="h-4 w-4" />
              </span>
              <div>
                <h2 className="font-display text-base font-bold text-white">
                  Broadcast &amp; Message Composer
                </h2>
                <p className="text-xs text-zinc-400">
                  Launch animated pop-ups, banners, toasts, or personal inbox messages
                </p>
              </div>
            </div>
          </div>

          {/* Audience */}
          <div>
            <p className="mb-2 text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
              Target Audience
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTargetScope('all')}
                className={cn(
                  'inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition',
                  targetScope === 'all'
                    ? 'border-red-500/60 bg-red-500/20 text-white shadow-[0_0_20px_-8px_rgba(239,68,68,0.85)]'
                    : 'border-white/10 bg-black/40 text-zinc-400 hover:border-white/25 hover:text-zinc-200'
                )}
              >
                <Users className="h-3.5 w-3.5" />
                All Users &amp; Visitors
              </button>
              <button
                type="button"
                onClick={() => setTargetScope('user')}
                className={cn(
                  'inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition',
                  targetScope === 'user'
                    ? 'border-red-500/60 bg-red-500/20 text-white shadow-[0_0_20px_-8px_rgba(239,68,68,0.85)]'
                    : 'border-white/10 bg-black/40 text-zinc-400 hover:border-white/25 hover:text-zinc-200'
                )}
              >
                <User className="h-3.5 w-3.5" />
                Individual User
              </button>
            </div>

            {targetScope === 'user' && (
              <div className="mt-3 space-y-2 rounded-2xl border border-white/[0.08] bg-black/45 p-3">
                <input
                  type="search"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Filter users by name or email..."
                  className="w-full rounded-xl border border-white/10 bg-black/55 px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-red-500/55"
                />
                <select
                  value={targetUserId}
                  onChange={(e) => setTargetUserId(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-black/70 px-3 py-2 text-xs text-white outline-none focus:border-red-500/55"
                >
                  <option value="">Choose a user...</option>
                  {matchingUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} — {u.email} ({u.osintTokens ?? 0} tok)
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Delivery Format */}
          <div>
            <p className="mb-2 text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
              Delivery Format
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(['popup', 'banner', 'bell', 'toast'] as NotificationDisplayType[]).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setDisplayType(fmt)}
                  className={cn(
                    'rounded-xl border px-3 py-2 text-[11.5px] font-bold transition',
                    displayType === fmt
                      ? 'border-red-500/60 bg-red-500/18 text-white'
                      : 'border-white/10 bg-black/40 text-zinc-400 hover:border-white/25 hover:text-zinc-200'
                  )}
                >
                  {DISPLAY_TYPE_LABELS[fmt]}
                </button>
              ))}
            </div>
          </div>

          {/* Tone */}
          <div>
            <p className="mb-2 text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
              Visual Style / Tone
            </p>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(TONE_STYLES) as NotificationTone[]).map((key) => {
                const st = TONE_STYLES[key];
                const Icon = st.icon;
                const active = tone === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTone(key)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold transition',
                      active
                        ? cn(st.badgeBg, st.badgeBorder, st.badgeText)
                        : 'border-white/10 bg-black/35 text-zinc-400 hover:text-zinc-200'
                    )}
                  >
                    <Icon className="h-3 w-3" />
                    {st.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Title & Message */}
          <div className="space-y-3">
            <div>
              <div className="mb-1 flex justify-between text-[11px]">
                <label className="font-bold tracking-wider text-zinc-400 uppercase">Title</label>
                <span className="font-mono text-zinc-500">{title.length}/100</span>
              </div>
              <input
                type="text"
                maxLength={100}
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Weekend Flash Drop — 20% Bonus Tokens"
                className="w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-red-500/60"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-[11px]">
                <label className="font-bold tracking-wider text-zinc-400 uppercase">Message</label>
                <span className="font-mono text-zinc-500">{message.length}/600</span>
              </div>
              <textarea
                rows={3}
                maxLength={600}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write a clear, concise announcement or personal note..."
                className="w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-red-500/60"
              />
            </div>
          </div>

          {/* Optional CTA & Expiry */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
                Action Button (Optional)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_LINKS.map((ql) => (
                  <button
                    key={ql.label}
                    type="button"
                    onClick={() => {
                      setCtaLabel(ql.cta);
                      setCtaUrl(ql.url);
                    }}
                    className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-zinc-400 transition hover:border-red-500/40 hover:text-white"
                  >
                    +{ql.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <input
                type="text"
                maxLength={40}
                value={ctaLabel}
                onChange={(e) => setCtaLabel(e.target.value)}
                placeholder="Button label (e.g. Explore Now)"
                className="rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-red-500/60"
              />
              <input
                type="text"
                maxLength={300}
                value={ctaUrl}
                onChange={(e) => setCtaUrl(e.target.value)}
                placeholder="/products or https://..."
                className="rounded-xl border border-white/10 bg-black/50 px-3 py-2 font-mono text-xs text-white placeholder-zinc-500 outline-none focus:border-red-500/60"
              />
            </div>

            <div>
              <p className="mb-1.5 text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
                Auto-Expire After
              </p>
              <div className="flex flex-wrap gap-1.5">
                {EXPIRY_OPTIONS.map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setExpiresInHours(opt.hours)}
                    className={cn(
                      'rounded-lg border px-3 py-1 font-mono text-[11px] font-semibold transition',
                      expiresInHours === opt.hours
                        ? 'border-red-500/60 bg-red-500/18 text-white'
                        : 'border-white/10 bg-black/40 text-zinc-400 hover:text-white'
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={sending}
            className="btn-crimson btn-shimmer inline-flex w-full items-center justify-center gap-2 rounded-full py-3 font-display text-sm font-bold tracking-wide text-white uppercase disabled:opacity-60"
          >
            {sending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Sending Live…
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                {targetScope === 'user'
                  ? `Send to ${selectedRecipient ? selectedRecipient.name : 'Selected User'}`
                  : 'Launch Live Broadcast'}
              </>
            )}
          </button>
        </form>

        {/* REAL-TIME LIVE PREVIEW */}
        <div className="lg:col-span-5">
          <div className="blaze-glass sticky top-24 overflow-hidden rounded-3xl p-6">
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-3.5">
              <span className="font-mono text-[10.5px] font-bold tracking-[0.18em] text-red-400 uppercase">
                Live Preview
              </span>
              <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] text-zinc-300 uppercase">
                {DISPLAY_TYPE_LABELS[displayType]}
              </span>
            </div>

            <div className="mt-5 flex min-h-[290px] items-center justify-center rounded-2xl border border-white/[0.06] bg-[radial-gradient(circle_at_top,rgba(120,10,20,0.22),rgba(4,1,2,0.96))] p-4">
              {displayType === 'banner' ? (
                <div className="relative flex w-full items-center gap-3 overflow-hidden rounded-2xl border border-white/14 bg-[#0d0205]/95 px-3.5 py-2.5 shadow-2xl">
                  <div
                    className={cn(
                      'pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r',
                      previewStyle.accentLine
                    )}
                  />
                  <span
                    className={cn(
                      'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border',
                      previewStyle.badgeBg,
                      previewStyle.badgeBorder
                    )}
                  >
                    <PreviewIcon className={cn('h-3.5 w-3.5', previewStyle.iconColor)} />
                  </span>
                  <div className="min-w-0 flex-1 text-xs">
                    <p className="truncate font-bold text-white">
                      {title || 'Your Banner Headline'}
                    </p>
                    <p className="truncate text-[11px] text-zinc-400">
                      {message || 'Short announcement message appears right under the navbar.'}
                    </p>
                  </div>
                  {ctaLabel && (
                    <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-zinc-950">
                      {ctaLabel}
                    </span>
                  )}
                </div>
              ) : (
                <motion.div
                  key={`${tone}-${displayType}`}
                  initial={{ opacity: 0.7, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className={cn(
                    'relative w-full overflow-hidden rounded-2xl border border-white/14 bg-gradient-to-br from-[#180509]/98 to-[#090204]/98 p-5 shadow-2xl',
                    displayType === 'toast' && 'max-w-xs'
                  )}
                >
                  <div
                    className={cn(
                      'pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r',
                      previewStyle.accentLine
                    )}
                  />
                  <div
                    className={cn(
                      'ax-orb-breathe pointer-events-none absolute -top-12 left-1/2 h-28 w-44 -translate-x-1/2 rounded-full blur-[54px]',
                      previewStyle.orbColor
                    )}
                  />
                  <div className="relative z-10">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={cn(
                          'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border',
                          previewStyle.badgeBg,
                          previewStyle.badgeBorder
                        )}
                      >
                        <PreviewIcon className={cn('h-4 w-4', previewStyle.iconColor)} />
                      </span>
                      <div>
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[9px] font-bold tracking-wider uppercase',
                            previewStyle.badgeBg,
                            previewStyle.badgeBorder,
                            previewStyle.badgeText
                          )}
                        >
                          {targetScope === 'user' ? 'Direct Message' : 'Announcement'}
                        </span>
                        <p className="mt-0.5 font-mono text-[9.5px] text-zinc-500">
                          {targetScope === 'user'
                            ? `To: ${selectedRecipient?.email || 'select a user'}`
                            : 'To: All users & visitors'}
                        </p>
                      </div>
                    </div>

                    <h3 className="font-display mt-4 text-lg font-extrabold text-white">
                      {title || 'Your message title appears here'}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed whitespace-pre-line text-zinc-300">
                      {message ||
                        'This is how your animated broadcast or personal message will appear live across the site.'}
                    </p>

                    <div className="mt-5 flex flex-wrap items-center gap-2">
                      {ctaLabel && (
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-[11px] font-bold',
                            previewStyle.buttonBg
                          )}
                        >
                          {ctaLabel}
                          <ArrowUpRight className="h-3 w-3" />
                        </span>
                      )}
                      {displayType === 'popup' && (
                        <span className="rounded-full border border-white/12 bg-white/[0.04] px-4 py-1.5 text-[11px] font-semibold text-zinc-300">
                          Got it
                        </span>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </div>

            <p className="mt-3 text-center font-mono text-[10px] text-zinc-500">
              {expiresInHours > 0
                ? `Auto-expires in ${expiresInHours}h · Synced via MongoDB`
                : 'Stays active until paused or deleted · Synced via MongoDB'}
            </p>
          </div>
        </div>
      </div>

      {/* Sent & Active Broadcasts History */}
      <div className="blaze-glass overflow-hidden rounded-3xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Bell className="h-4 w-4 text-red-400" />
            <h2 className="text-sm font-bold text-white">Active &amp; Sent Notifications</h2>
            <span className="rounded-full bg-white/[0.06] px-2 py-0.5 font-mono text-[10px] text-zinc-300">
              {filteredList.length}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {(['all', 'broadcast', 'personal'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setScopeFilter(f)}
                className={cn(
                  'rounded-full px-3 py-1 text-[11px] font-semibold capitalize transition',
                  scopeFilter === f
                    ? 'bg-red-500/22 text-white ring-1 ring-red-500/45'
                    : 'text-zinc-400 hover:text-white'
                )}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {filteredList.length === 0 ? (
          <p className="px-5 py-12 text-center text-xs text-zinc-500">
            No notifications sent yet. Use the composer above to send your first live pop-up or
            personal message.
          </p>
        ) : (
          <div className="divide-y divide-white/[0.05]">
            {filteredList.map((n) => {
              const st = TONE_STYLES[n.tone] || TONE_STYLES.info;
              const Icon = st.icon;
              const expired = Boolean(n.expiresAt && new Date(n.expiresAt).getTime() <= Date.now());
              const isBusy = busyId === n.id;

              return (
                <div
                  key={n.id}
                  className="flex flex-col justify-between gap-4 px-5 py-4 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className={cn(
                        'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border',
                        st.badgeBg,
                        st.badgeBorder
                      )}
                    >
                      <Icon className={cn('h-4 w-4', st.iconColor)} />
                    </span>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate font-bold text-white">{n.title}</span>
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase',
                            expired
                              ? 'bg-zinc-500/20 text-zinc-400'
                              : n.active
                                ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/35'
                                : 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/35'
                          )}
                        >
                          {expired ? 'Expired' : n.active ? 'Live' : 'Paused'}
                        </span>
                        <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[9.5px] text-zinc-300 uppercase">
                          {DISPLAY_TYPE_LABELS[n.displayType]}
                        </span>
                        <span className="rounded-full border border-red-500/25 bg-red-500/10 px-2 py-0.5 font-mono text-[9.5px] text-red-200">
                          {n.targetScope === 'user' ? n.targetUserEmail || 'Personal' : 'All Users'}
                        </span>
                      </div>
                      <p className="line-clamp-2 text-xs text-zinc-400">{n.message}</p>
                      <p className="font-mono text-[10px] text-zinc-500">
                        {formatRelativeTime(n.createdAt)} · {n.readCount} read · {n.dismissedCount}{' '}
                        dismissed
                        {n.expiresAt ? ` · Expires ${new Date(n.expiresAt).toLocaleString()}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy || expired}
                      onClick={() => void handleToggleActive(n)}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/[0.04] px-3 py-1.5 text-[11px] font-semibold text-zinc-200 transition hover:border-red-500/45 hover:text-white disabled:opacity-45"
                    >
                      {n.active ? (
                        <>
                          <Pause className="h-3 w-3" /> Pause
                        </>
                      ) : (
                        <>
                          <Play className="h-3 w-3 text-emerald-400" /> Resume
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDelete(n)}
                      aria-label={`Delete ${n.title}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-500/30 bg-red-500/10 text-red-300 transition hover:bg-red-500/22 hover:text-white disabled:opacity-45"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
