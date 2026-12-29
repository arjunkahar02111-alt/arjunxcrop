import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Globe, Wallet, X } from 'lucide-react';
import { CURRENCIES, LANGUAGES } from '../../data/siteConfig';
import { useStore } from '../../context/StoreContext';
import { FlagIcon } from '../ui/FlagIcon';
import { usePageScrollLock } from '../../utils/scrollLock';
import { cn } from '../../utils/format';

export function PreferencesModal() {
  const {
    prefsOpen,
    setPrefsOpen,
    prefsInitialTab,
    currency,
    setCurrencyCode,
    language,
    setLanguageCode,
    fxLive,
    t,
  } = useStore();
  const [tab, setTab] = useState<'currency' | 'language'>(prefsInitialTab);
  usePageScrollLock(prefsOpen);

  useEffect(() => {
    if (prefsOpen) setTab(prefsInitialTab);
  }, [prefsOpen, prefsInitialTab]);

  useEffect(() => {
    if (!prefsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPrefsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [prefsOpen, setPrefsOpen]);

  return (
    <AnimatePresence>
      {prefsOpen && (
        <div
          className="fixed inset-0 z-[520] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t.settings}
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={() => setPrefsOpen(false)}
            className="absolute inset-0 bg-black/72 backdrop-blur-md"
          />

          {/* Modal panel */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-lg overflow-hidden rounded-3xl border border-white/12 bg-[#120608]/92 shadow-[0_32px_90px_-20px_rgba(0,0,0,0.92),0_0_50px_-28px_rgba(220,38,38,0.45)] backdrop-blur-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
              <div>
                <h2 className="text-base font-bold text-white">{t.settings}</h2>
                <p className="text-xs text-zinc-400">Currency & display language</p>
              </div>
              <button
                type="button"
                onClick={() => setPrefsOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-zinc-400 transition hover:bg-white/10 hover:text-white"
                aria-label="Close preferences"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Segmented tabs */}
            <div className="px-6 pt-5">
              <div className="relative grid grid-cols-2 rounded-2xl border border-white/[0.08] bg-black/45 p-1">
                {(['currency', 'language'] as const).map((key) => {
                  const active = tab === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setTab(key)}
                      className={cn(
                        'relative z-10 flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-colors',
                        active ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="prefs-tab-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 -z-10 rounded-xl bg-gradient-to-b from-red-500 to-red-600 shadow-[0_6px_20px_-6px_rgba(239,68,68,0.85)]"
                        />
                      )}
                      {key === 'currency' ? (
                        <Wallet className="h-4 w-4" />
                      ) : (
                        <Globe className="h-4 w-4" />
                      )}
                      {key === 'currency' ? t.currency : t.language}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Grid body */}
            <div className="ax-modal-scroll max-h-[340px] overflow-y-auto overscroll-contain px-6 py-5" data-lenis-prevent>
              <AnimatePresence mode="wait">
                {tab === 'currency' ? (
                  <motion.div
                    key="currency-grid"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    className="grid grid-cols-2 gap-2.5"
                  >
                    {CURRENCIES.map((c) => {
                      const active = c.code === currency.code;
                      return (
                        <button
                          key={c.code}
                          type="button"
                          onClick={() => setCurrencyCode(c.code)}
                          className={cn(
                            'flex items-center justify-between rounded-2xl border px-3.5 py-3 text-left transition-all',
                            active
                              ? 'border-red-500/65 bg-red-500/14 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                              : 'border-white/[0.08] bg-white/[0.03] text-zinc-300 hover:border-white/20 hover:bg-white/[0.06]'
                          )}
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-black/45 text-xs font-bold text-red-400">
                              {c.symbol.trim()}
                            </span>
                            <div>
                              <p className="text-sm font-bold leading-none text-white">{c.code}</p>
                              <p className="mt-1 text-[11px] text-zinc-400">{c.label}</p>
                            </div>
                          </div>
                          {active && <Check className="h-4 w-4 text-red-400" />}
                        </button>
                      );
                    })}
                  </motion.div>
                ) : (
                  <motion.div
                    key="language-grid"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    className="grid grid-cols-2 gap-2.5"
                  >
                    {LANGUAGES.map((l) => {
                      const active = l.code === language.code;
                      return (
                        <button
                          key={l.code}
                          type="button"
                          onClick={() => setLanguageCode(l.code)}
                          className={cn(
                            'flex items-center justify-between rounded-2xl border px-3.5 py-3 text-left transition-all',
                            active
                              ? 'border-red-500/65 bg-red-500/14 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                              : 'border-white/[0.08] bg-white/[0.03] text-zinc-300 hover:border-white/20 hover:bg-white/[0.06]'
                          )}
                        >
                          <div className="flex items-center gap-2.5">
                            <FlagIcon flag={l.flag} />
                            <div>
                              <p className="text-sm font-semibold leading-none text-white">
                                {l.nativeLabel}
                              </p>
                              <p className="mt-1 text-[11px] text-zinc-400">{l.label}</p>
                            </div>
                          </div>
                          {active && <Check className="h-4 w-4 text-red-400" />}
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-white/[0.08] bg-black/35 px-6 py-4">
              <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
                <span>
                  <span className="text-zinc-200">{currency.code}</span> ·{' '}
                  <span className="text-zinc-200">{language.nativeLabel}</span>
                </span>
                {fxLive && (
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                    Live rates
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPrefsOpen(false)}
                className="btn-crimson btn-shimmer rounded-full px-5 py-2 text-xs font-bold tracking-wide text-white"
              >
                {t.done}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
