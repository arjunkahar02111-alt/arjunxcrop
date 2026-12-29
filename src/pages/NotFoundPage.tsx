import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Command, SearchCheck, Sparkles } from 'lucide-react';
import { SITE_CONFIG } from '../data/siteConfig';
import { useStore } from '../context/StoreContext';
import { setPageMeta } from '../utils/seo';

export function NotFoundPage() {
  const { setCommandOpen } = useStore();

  useEffect(() => {
    setPageMeta(
      `Page Not Found — ${SITE_CONFIG.brandFull}`,
      `The requested route does not exist on ${SITE_CONFIG.brandFull}.`
    );
  }, []);

  return (
    <section className="relative mx-auto flex min-h-[78vh] max-w-3xl flex-col items-center justify-center px-5 pt-28 pb-24 text-center sm:px-8">
      <div
        className="ax-orb-breathe pointer-events-none absolute top-1/2 left-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-red-600/20 blur-[96px]"
        aria-hidden="true"
      />

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 flex flex-col items-center"
      >
        <div className="mb-3 inline-flex items-center gap-3">
          <span className="h-[1.5px] w-8 rounded-full bg-gradient-to-r from-transparent to-red-500" />
          <span className="font-mono text-[11px] font-semibold tracking-[0.28em] text-zinc-400 uppercase">
            Route Missing
          </span>
          <span className="h-[1.5px] w-8 rounded-full bg-gradient-to-l from-transparent to-red-500" />
        </div>

        <h1 className="font-display select-none text-[7.5rem] leading-none font-black tracking-tighter sm:text-[10.5rem]">
          <span className="blaze-text-gradient drop-shadow-[0_0_48px_rgba(239,68,68,0.45)]">
            404
          </span>
        </h1>

        <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Nothing lives at this address
        </h2>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-zinc-400">
          The link may have moved, expired, or been mistyped. Jump back to the storefront, run a
          vehicle lookup, or press{' '}
          <kbd className="rounded border border-white/15 bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11px] text-zinc-200">
            ⌘K
          </kbd>{' '}
          to search anything.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="btn-crimson btn-shimmer inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-bold text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return Home
          </Link>
          <Link
            to="/products"
            className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-5 py-2.5 text-xs font-semibold text-zinc-200 transition hover:border-red-500/45 hover:text-white"
          >
            <Sparkles className="h-3.5 w-3.5 text-red-400" />
            Solutions
          </Link>
          <Link
            to="/osint"
            className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-5 py-2.5 text-xs font-semibold text-zinc-200 transition hover:border-red-500/45 hover:text-white"
          >
            <SearchCheck className="h-3.5 w-3.5 text-red-400" />
            OSINT Console
          </Link>
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/45 px-4 py-2.5 text-xs font-semibold text-zinc-300 transition hover:border-red-500/40 hover:text-white"
          >
            <Command className="h-3.5 w-3.5 text-red-400" />
            Quick Search
          </button>
        </div>
      </motion.div>
    </section>
  );
}
