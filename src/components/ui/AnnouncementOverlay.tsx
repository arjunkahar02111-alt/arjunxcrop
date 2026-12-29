import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Sparkles, User, X } from 'lucide-react';
import { useNotifications } from '../../context/NotificationContext';
import { usePageScrollLock } from '../../utils/scrollLock';
import { cn } from '../../utils/format';
import { formatRelativeTime, isExternalHref, TONE_STYLES } from './notificationMeta';

export function AnnouncementOverlay() {
  const { activeBanner, activePopup, dismiss } = useNotifications();

  usePageScrollLock(Boolean(activePopup));

  useEffect(() => {
    if (!activePopup) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') void dismiss(activePopup.id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activePopup, dismiss]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <>
      {/* 1. Slim Floating Announcement Banner */}
      <AnimatePresence>
        {activeBanner && (
          <motion.div
            key={activeBanner.id}
            initial={{ y: -24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -24, opacity: 0 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-0 top-[76px] z-[390] flex justify-center px-3 sm:top-[84px] sm:px-5"
            role="status"
          >
            {(() => {
              const style = TONE_STYLES[activeBanner.tone] || TONE_STYLES.promo;
              const Icon = style.icon;
              const external = activeBanner.ctaUrl ? isExternalHref(activeBanner.ctaUrl) : false;

              return (
                <div className="relative flex w-full max-w-3xl items-center gap-3 overflow-hidden rounded-2xl border border-white/14 bg-[#0d0205]/92 px-4 py-2.5 shadow-[0_18px_48px_-14px_rgba(0,0,0,0.9)] backdrop-blur-2xl">
                  <div
                    className={cn(
                      'pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r opacity-90',
                      style.accentLine
                    )}
                    aria-hidden="true"
                  />
                  <span
                    className={cn(
                      'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border',
                      style.badgeBg,
                      style.badgeBorder
                    )}
                  >
                    <Icon className={cn('h-3.5 w-3.5', style.iconColor)} />
                  </span>

                  <div className="min-w-0 flex-1 text-xs leading-snug">
                    <span className="font-bold text-white">{activeBanner.title}</span>
                    {activeBanner.message && (
                      <span className="ml-2 text-zinc-300">{activeBanner.message}</span>
                    )}
                  </div>

                  {activeBanner.ctaUrl && activeBanner.ctaLabel && (
                    external ? (
                      <a
                        href={activeBanner.ctaUrl}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => void dismiss(activeBanner.id)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-zinc-950 transition hover:bg-zinc-200"
                      >
                        {activeBanner.ctaLabel}
                        <ArrowUpRight className="h-3 w-3" />
                      </a>
                    ) : (
                      <Link
                        to={activeBanner.ctaUrl}
                        onClick={() => void dismiss(activeBanner.id)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-zinc-950 transition hover:bg-zinc-200"
                      >
                        {activeBanner.ctaLabel}
                        <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    )
                  )}

                  <button
                    type="button"
                    onClick={() => void dismiss(activeBanner.id)}
                    aria-label="Dismiss announcement"
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-zinc-400 transition hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })()}
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. Center Animated Broadcast / Personal Message Pop-Up Modal */}
      <AnimatePresence>
        {activePopup && (
          <div
            key={activePopup.id}
            className="fixed inset-0 z-[920] flex items-center justify-center p-4 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ax-popup-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => void dismiss(activePopup.id)}
              className="absolute inset-0 bg-black/78 backdrop-blur-md"
            />

            {(() => {
              const style = TONE_STYLES[activePopup.tone] || TONE_STYLES.promo;
              const Icon = style.icon;
              const isPersonal = activePopup.targetScope === 'user';
              const external = activePopup.ctaUrl ? isExternalHref(activePopup.ctaUrl) : false;

              return (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.94, y: 12 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                  data-lenis-prevent
                  className="ax-modal-scroll relative z-10 max-h-[86vh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-3xl border border-white/14 bg-gradient-to-br from-[#160408]/98 via-[#0c0204]/98 to-[#060102] p-7 shadow-[0_32px_96px_-18px_rgba(0,0,0,0.96)] sm:p-8"
                >
                  {/* Animated aura & corner reticles */}
                  <div
                    className={cn(
                      'ax-orb-breathe pointer-events-none absolute -top-20 left-1/2 h-48 w-72 -translate-x-1/2 rounded-full blur-[78px]',
                      style.orbColor
                    )}
                    aria-hidden="true"
                  />
                  <div
                    className={cn(
                      'pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r',
                      style.accentLine
                    )}
                    aria-hidden="true"
                  />
                  <span className="pointer-events-none absolute top-0 left-0 h-6 w-6 border-t border-l border-red-400/60" aria-hidden="true" />
                  <span className="pointer-events-none absolute top-0 right-0 h-6 w-6 border-t border-r border-red-400/60" aria-hidden="true" />
                  <span className="pointer-events-none absolute bottom-0 left-0 h-6 w-6 border-b border-l border-red-400/40" aria-hidden="true" />
                  <span className="pointer-events-none absolute right-0 bottom-0 h-6 w-6 border-r border-b border-red-400/40" aria-hidden="true" />

                  <button
                    type="button"
                    onClick={() => void dismiss(activePopup.id)}
                    aria-label="Close message"
                    className="absolute top-4 right-4 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-black/40 text-zinc-400 transition hover:border-white/25 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>

                  <div className="relative z-10">
                    <div className="flex items-center gap-3">
                      <span
                        className={cn(
                          'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border shadow-[0_0_26px_-8px_rgba(239,68,68,0.8)]',
                          style.badgeBg,
                          style.badgeBorder
                        )}
                      >
                        <Icon className={cn('h-5 w-5', style.iconColor)} />
                      </span>
                      <div>
                        <span
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[9.5px] font-bold tracking-[0.16em] uppercase',
                            style.badgeBg,
                            style.badgeBorder,
                            style.badgeText
                          )}
                        >
                          {isPersonal ? (
                            <>
                              <User className="h-2.5 w-2.5" /> Direct Message
                            </>
                          ) : (
                            <>
                              <Sparkles className="h-2.5 w-2.5" /> Announcement
                            </>
                          )}
                        </span>
                        <p className="mt-1 font-mono text-[10px] text-zinc-500">
                          From ArjunXCorporation · {formatRelativeTime(activePopup.createdAt)}
                        </p>
                      </div>
                    </div>

                    <h2
                      id="ax-popup-title"
                      className="font-display mt-5 text-2xl leading-tight font-extrabold tracking-tight text-white sm:text-[1.7rem]"
                    >
                      {activePopup.title}
                    </h2>
                    <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-zinc-300">
                      {activePopup.message}
                    </p>

                    <div className="mt-7 flex flex-wrap items-center gap-3">
                      {activePopup.ctaUrl && activePopup.ctaLabel && (
                        external ? (
                          <a
                            href={activePopup.ctaUrl}
                            target="_blank"
                            rel="noreferrer"
                            onClick={() => void dismiss(activePopup.id)}
                            className={cn(
                              'inline-flex items-center justify-center gap-2 rounded-full px-6 py-2.5 text-xs font-bold transition',
                              style.buttonBg
                            )}
                          >
                            {activePopup.ctaLabel}
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </a>
                        ) : (
                          <Link
                            to={activePopup.ctaUrl}
                            onClick={() => void dismiss(activePopup.id)}
                            className={cn(
                              'inline-flex items-center justify-center gap-2 rounded-full px-6 py-2.5 text-xs font-bold transition',
                              style.buttonBg
                            )}
                          >
                            {activePopup.ctaLabel}
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </Link>
                        )
                      )}

                      <button
                        type="button"
                        onClick={() => void dismiss(activePopup.id)}
                        className={cn(
                          'inline-flex items-center justify-center rounded-full px-5 py-2.5 text-xs font-semibold transition',
                          activePopup.ctaUrl && activePopup.ctaLabel
                            ? 'border border-white/12 bg-white/[0.04] text-zinc-300 hover:border-white/25 hover:text-white'
                            : style.buttonBg
                        )}
                      >
                        Got it
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })()}
          </div>
        )}
      </AnimatePresence>
    </>,
    document.body
  );
}
