import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  BellRing,
  CheckCircle2,
  Coins,
  Loader2,
  Mail,
  MessageSquare,
  Send,
  X,
} from 'lucide-react';
import { api, ApiError, type ApiTokenRequest } from '../../lib/api';
import { SITE_CONFIG } from '../../data/siteConfig';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { usePageScrollLock } from '../../utils/scrollLock';
import { cn } from '../../utils/format';

interface BuyTokensModalProps {
  open: boolean;
  onClose: () => void;
}

const PACKS = [
  { tokens: 50, searches: 5, label: 'Starter' },
  { tokens: 100, searches: 10, label: 'Standard' },
  { tokens: 250, searches: 25, label: 'Pro' },
  { tokens: 500, searches: 50, label: 'Studio' },
];

/**
 * Obsidian-crimson modal allowing signed-in members to request/buy OSINT tokens,
 * send a Discord-backed reminder to the admin on pending requests, or reach support directly.
 */
export function BuyTokensModal({ open, onClose }: BuyTokensModalProps) {
  const { user, appConfig, refreshAuth } = useAuth();
  const { showToast } = useToast();

  const [selectedTokens, setSelectedTokens] = useState(100);
  const [contactHandle, setContactHandle] = useState('');
  const [note, setNote] = useState('');
  const [requests, setRequests] = useState<ApiTokenRequest[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [remindingId, setRemindingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadMine = useCallback(async () => {
    if (!user) return;
    setLoadingList(true);
    try {
      const res = await api.osint.myTokenRequests();
      setRequests(res.requests || []);
    } catch {
      // silent fallback
    } finally {
      setLoadingList(false);
    }
  }, [user]);

  usePageScrollLock(open);

  useEffect(() => {
    if (!open) return;
    setError(null);
    void loadMine();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose, loadMine]);

  const pendingRequest = requests.find((r) => r.status === 'pending') ?? null;
  const lookupCost = appConfig.osintVehicleCost ?? 10;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!Number.isInteger(selectedTokens) || selectedTokens < 10 || selectedTokens > 50000) {
      setError('Enter a whole number between 10 and 50,000 tokens.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.osint.createTokenRequest({
        requestedTokens: selectedTokens,
        contactHandle: contactHandle.trim(),
        note: note.trim(),
      });
      setRequests((prev) => [res.request, ...prev]);
      setNote('');
      showToast({
        title: 'Request sent to admin',
        description: `Asked for ${selectedTokens} OSINT tokens. The admin has been notified.`,
        variant: 'success',
      });
    } catch (err) {
      if (err instanceof ApiError && err.code === 'REQUEST_PENDING') {
        void loadMine();
      }
      setError(err instanceof Error ? err.message : 'Unable to send request right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemind = async (reqId: string) => {
    setError(null);
    setRemindingId(reqId);
    try {
      const res = await api.osint.remindTokenRequest(reqId);
      setRequests((prev) => prev.map((r) => (r.id === reqId ? res.request : r)));
      showToast({
        title: 'Reminder sent',
        description: `Admin pinged again (#${res.request.reminderCount}).`,
        variant: 'success',
      });
      await refreshAuth();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Please wait a few minutes before reminding again.');
    } finally {
      setRemindingId(null);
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
          aria-label="Buy OSINT Tokens"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/78 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="auth-beam-card relative z-10 w-full max-w-lg"
          >
            <div
              className="auth-beam-card-inner ax-modal-scroll max-h-[84vh] overflow-y-auto overscroll-contain p-6 sm:p-7"
              data-lenis-prevent
            >
              <button
                type="button"
                onClick={onClose}
                aria-label="Close token modal"
                className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-zinc-400 transition hover:border-white/25 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-red-500/35 bg-red-500/15 text-red-400">
                  <Coins className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-display text-xl font-bold text-white">Buy OSINT Tokens</h3>
                  <p className="text-xs text-zinc-400">
                    Current balance:{' '}
                    <span className="font-mono font-bold text-white tabular-nums">
                      {user?.osintTokens ?? 0}
                    </span>{' '}
                    · {lookupCost} tokens per lookup
                  </p>
                </div>
              </div>

              {/* Active Pending Request Banner with Remind Admin button */}
              {pendingRequest ? (
                <div className="mt-5 rounded-2xl border border-amber-500/30 bg-amber-500/[0.07] p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="flex items-center gap-2 font-display text-sm font-bold text-amber-200">
                        <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" />
                        Pending Request · {pendingRequest.requestedTokens} Tokens
                      </p>
                      <p className="mt-1 text-xs text-zinc-300">
                        Sent {new Date(pendingRequest.createdAt).toLocaleString()}
                        {pendingRequest.reminderCount > 0 &&
                          ` · Reminded ${pendingRequest.reminderCount}×`}
                      </p>
                      {pendingRequest.note && (
                        <p className="mt-1.5 text-xs text-zinc-400">&ldquo;{pendingRequest.note}&rdquo;</p>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={remindingId === pendingRequest.id}
                      onClick={() => void handleRemind(pendingRequest.id)}
                      className="btn-crimson inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white disabled:opacity-60"
                    >
                      {remindingId === pendingRequest.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <BellRing className="h-3.5 w-3.5" />
                      )}
                      Remind Admin
                    </button>
                    <a
                      href={SITE_CONFIG.discordInvite}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-zinc-200 transition hover:border-red-500/40 hover:text-white"
                    >
                      <MessageSquare className="h-3.5 w-3.5 text-red-400" />
                      Discord
                      <ArrowUpRight className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                  {/* Pack Grid */}
                  <div>
                    <p className="mb-2 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                      Select Token Pack
                    </p>
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      {PACKS.map((pack) => {
                        const active = selectedTokens === pack.tokens;
                        return (
                          <button
                            key={pack.tokens}
                            type="button"
                            onClick={() => setSelectedTokens(pack.tokens)}
                            className={cn(
                              'rounded-2xl border p-3 text-left transition-all',
                              active
                                ? 'border-red-500/70 bg-red-500/16 shadow-[0_0_20px_-10px_rgba(239,68,68,0.85)]'
                                : 'border-white/10 bg-white/[0.03] hover:border-white/25'
                            )}
                          >
                            <p className="font-mono text-[9.5px] tracking-widest text-zinc-400 uppercase">
                              {pack.label}
                            </p>
                            <p className="mt-1 font-display text-xl font-extrabold text-white tabular-nums">
                              {pack.tokens}
                            </p>
                            <p className="text-[10px] text-zinc-400">{pack.searches} lookups</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Custom Token Amount + Contact */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="block">
                      <span className="mb-1.5 block text-[11px] font-semibold text-zinc-300">
                        Custom Tokens
                      </span>
                      <input
                        type="number"
                        min={10}
                        max={50000}
                        step={10}
                        value={selectedTokens}
                        onChange={(e) =>
                          setSelectedTokens(Math.max(0, Number.parseInt(e.target.value || '0', 10)))
                        }
                        className="w-full rounded-xl border border-white/12 bg-black/55 px-3.5 py-2.5 font-mono text-sm text-white focus:border-red-500/55 focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block text-[11px] font-semibold text-zinc-300">
                        Discord / Contact (optional)
                      </span>
                      <input
                        type="text"
                        value={contactHandle}
                        onChange={(e) => setContactHandle(e.target.value)}
                        placeholder="@username or phone"
                        maxLength={120}
                        className="w-full rounded-xl border border-white/12 bg-black/55 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-red-500/55 focus:outline-none"
                      />
                    </label>
                  </div>

                  <label className="block">
                    <span className="mb-1.5 block text-[11px] font-semibold text-zinc-300">
                      Message to Admin (optional)
                    </span>
                    <textarea
                      rows={2}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="I would like to purchase OSINT tokens for my account."
                      maxLength={400}
                      className="w-full resize-none rounded-xl border border-white/12 bg-black/55 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-red-500/55 focus:outline-none"
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-crimson btn-shimmer flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 font-display text-sm font-bold tracking-[0.04em] text-white uppercase disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Sending Request…
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        Request {selectedTokens} Tokens
                      </>
                    )}
                  </button>
                </form>
              )}

              {error && (
                <p className="mt-3 rounded-xl border border-red-500/35 bg-red-500/12 px-3.5 py-2.5 text-xs text-red-200">
                  {error}
                </p>
              )}

              {/* Direct Contact Channels */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-4">
                <span className="text-[11px] text-zinc-400">Prefer direct contact?</span>
                <div className="flex items-center gap-2">
                  <a
                    href={SITE_CONFIG.discordInvite}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-semibold text-zinc-200 transition hover:border-red-500/40 hover:text-white"
                  >
                    <MessageSquare className="h-3.5 w-3.5 text-red-400" />
                    Discord
                  </a>
                  <a
                    href={`mailto:${SITE_CONFIG.email}?subject=OSINT%20Token%20Top-Up%20(${encodeURIComponent(user?.email || '')})`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-semibold text-zinc-200 transition hover:border-red-500/40 hover:text-white"
                  >
                    <Mail className="h-3.5 w-3.5 text-red-400" />
                    Email
                  </a>
                </div>
              </div>

              {/* Recent Request History */}
              {!loadingList && requests.length > 0 && (
                <div className="mt-5 border-t border-white/[0.07] pt-4">
                  <p className="mb-2 font-mono text-[10px] font-semibold tracking-wider text-zinc-500 uppercase">
                    Your Recent Requests
                  </p>
                  <div className="space-y-1.5">
                    {requests.slice(0, 4).map((r) => (
                      <div
                        key={r.id}
                        className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-xs"
                      >
                        <span className="font-mono font-semibold text-zinc-200 tabular-nums">
                          {r.requestedTokens} tokens
                        </span>
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase',
                            r.status === 'approved'
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : r.status === 'rejected'
                                ? 'bg-red-500/15 text-red-300'
                                : 'bg-amber-500/15 text-amber-300'
                          )}
                        >
                          {r.status === 'approved' && <CheckCircle2 className="h-3 w-3" />}
                          {r.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
