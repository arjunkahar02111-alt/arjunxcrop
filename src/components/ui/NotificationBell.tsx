import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Bell, CheckCheck, User, X } from 'lucide-react';
import { useNotifications } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext';
import { usePageScrollLock } from '../../utils/scrollLock';
import { cn } from '../../utils/format';
import { formatRelativeTime, isExternalHref, TONE_STYLES } from './notificationMeta';

export function NotificationBell() {
  const { items, unreadCount, markRead, markAllRead } = useNotifications();
  const { isAuthenticated } = useAuth();
  const [open, setOpen] = useState(false);

  usePageScrollLock(open);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  // Show bell for all signed-in members, or for guests only when there's an active broadcast
  if (!isAuthenticated && items.length === 0) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        title="Notifications & updates"
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-zinc-200 transition hover:border-red-500/45 hover:bg-red-500/14 hover:text-white"
      >
        <Bell className={cn('h-4 w-4', unreadCount > 0 && 'text-red-300')} />
        {unreadCount > 0 && (
          <motion.span
            key={unreadCount}
            initial={{ scale: 0.4 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 520, damping: 18 }}
            className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9.5px] font-bold text-white shadow-[0_0_12px_rgba(239,68,68,0.95)]"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </motion.span>
        )}
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <div
                className="fixed inset-0 z-[880] flex justify-end"
                role="dialog"
                aria-modal="true"
                aria-label="Notifications inbox"
              >
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setOpen(false)}
                  className="absolute inset-0 bg-black/62 backdrop-blur-sm"
                />

                <motion.aside
                  initial={{ x: '100%', opacity: 0.6 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: '100%', opacity: 0.6 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-white/[0.11] bg-[#0b0204]/96 shadow-[-24px_0_80px_rgba(0,0,0,0.85)] backdrop-blur-2xl"
                >
                  <div className="corp-laser-line h-[1.5px] w-full shrink-0" aria-hidden="true" />

                  <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-red-500/35 bg-red-500/14 text-red-400">
                        <Bell className="h-4 w-4" />
                      </span>
                      <div>
                        <h2 className="font-display text-sm font-bold tracking-wide text-white uppercase">
                          Notifications
                        </h2>
                        <p className="font-mono text-[10px] text-zinc-500">
                          {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={() => void markAllRead()}
                          className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[10.5px] font-semibold text-zinc-300 transition hover:border-red-500/45 hover:text-white"
                        >
                          <CheckCheck className="h-3 w-3 text-red-400" />
                          Mark read
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setOpen(false)}
                        aria-label="Close notifications"
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-zinc-400 transition hover:border-white/25 hover:text-white"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div
                    data-lenis-prevent
                    className="ax-modal-scroll flex-1 overflow-y-auto overscroll-contain p-4"
                  >
                    {items.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-20 text-center">
                        <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] text-zinc-500">
                          <Bell className="h-5 w-5" />
                        </span>
                        <p className="mt-4 text-sm font-semibold text-zinc-300">
                          No messages right now
                        </p>
                        <p className="mt-1 max-w-xs text-xs text-zinc-500">
                          Announcements, release notes, and direct messages from the admin will
                          appear here.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {items.map((item) => {
                          const style = TONE_STYLES[item.tone] || TONE_STYLES.info;
                          const Icon = style.icon;
                          const isPersonal = item.targetScope === 'user';
                          const external = item.ctaUrl ? isExternalHref(item.ctaUrl) : false;

                          return (
                            <motion.div
                              key={item.id}
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              onClick={() => {
                                if (!item.isRead) void markRead(item.id);
                              }}
                              className={cn(
                                'relative overflow-hidden rounded-2xl border p-4 transition',
                                item.isRead
                                  ? 'border-white/[0.07] bg-white/[0.02]'
                                  : 'border-red-500/35 bg-gradient-to-br from-[#190609]/92 to-[#0b0204]/90 shadow-[0_12px_30px_-16px_rgba(239,68,68,0.55)]'
                              )}
                            >
                              {!item.isRead && (
                                <span
                                  className="absolute top-4 right-4 h-2 w-2 rounded-full bg-red-500 shadow-[0_0_10px_#ef4444]"
                                  aria-label="Unread"
                                />
                              )}

                              <div className="flex items-start gap-3">
                                <span
                                  className={cn(
                                    'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border',
                                    style.badgeBg,
                                    style.badgeBorder
                                  )}
                                >
                                  <Icon className={cn('h-4 w-4', style.iconColor)} />
                                </span>

                                <div className="min-w-0 flex-1 pr-3">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {isPersonal && (
                                      <span className="inline-flex items-center gap-1 rounded-full border border-red-400/40 bg-red-500/20 px-2 py-0.5 font-mono text-[9.5px] font-bold tracking-wider text-red-200 uppercase">
                                        <User className="h-2.5 w-2.5" />
                                        Personal
                                      </span>
                                    )}
                                    <span className="font-mono text-[10px] text-zinc-500">
                                      {formatRelativeTime(item.createdAt)}
                                    </span>
                                  </div>

                                  <h3 className="mt-1.5 text-sm font-bold text-white">
                                    {item.title}
                                  </h3>
                                  <p className="mt-1 text-xs leading-relaxed whitespace-pre-line text-zinc-300">
                                    {item.message}
                                  </p>

                                  {item.ctaUrl && item.ctaLabel && (
                                    <div className="mt-3">
                                      {external ? (
                                        <a
                                          href={item.ctaUrl}
                                          target="_blank"
                                          rel="noreferrer"
                                          onClick={() => void markRead(item.id)}
                                          className="inline-flex items-center gap-1 rounded-lg border border-red-500/35 bg-red-500/14 px-3 py-1.5 text-[11px] font-semibold text-red-100 transition hover:border-red-400 hover:bg-red-500/25 hover:text-white"
                                        >
                                          {item.ctaLabel}
                                          <ArrowUpRight className="h-3 w-3" />
                                        </a>
                                      ) : (
                                        <Link
                                          to={item.ctaUrl}
                                          onClick={() => {
                                            void markRead(item.id);
                                            setOpen(false);
                                          }}
                                          className="inline-flex items-center gap-1 rounded-lg border border-red-500/35 bg-red-500/14 px-3 py-1.5 text-[11px] font-semibold text-red-100 transition hover:border-red-400 hover:bg-red-500/25 hover:text-white"
                                        >
                                          {item.ctaLabel}
                                          <ArrowUpRight className="h-3 w-3" />
                                        </Link>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </motion.aside>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
