import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight, Eye, ShieldCheck, Sparkles } from 'lucide-react';

/** Clearly-labeled redacted demo dossier so guests see the real output quality before signing up. */
export function SampleDossierPreview({ freeSignupTokens = 10 }: { freeSignupTokens?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="relative mt-7 overflow-hidden rounded-3xl border border-white/[0.1] bg-gradient-to-br from-[#160408]/90 via-[#0b0204]/92 to-[#060102]"
    >
      {/* Watermark badge */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-white/[0.025] px-5 py-3">
        <span className="inline-flex items-center gap-2 font-mono text-[10px] font-bold tracking-[0.2em] text-red-300 uppercase">
          <Eye className="h-3.5 w-3.5 text-red-400" />
          Sample Output Preview · Redacted Demo
        </span>
        <span className="rounded-full border border-white/10 bg-black/50 px-2.5 py-0.5 font-mono text-[9.5px] text-zinc-400 uppercase">
          No real data shown
        </span>
      </div>

      <div className="p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-3">
            <div className="ax-plate-sheen inline-flex items-center rounded-lg border border-white/20 bg-gradient-to-b from-zinc-900 to-black">
              <span className="border-r border-white/15 bg-red-600/25 px-2.5 py-1.5 font-mono text-[10px] font-bold tracking-[0.2em] text-red-200">
                IND
              </span>
              <span className="px-4 py-1.5 font-mono text-base font-bold tracking-[0.22em] text-white sm:text-lg">
                XX 00 AB 1234
              </span>
            </div>
            <div>
              <h4 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                <span className="bg-gradient-to-r from-white via-zinc-100 to-rose-200 bg-clip-text text-transparent">
                  Example Touring Sedan
                </span>
              </h4>
              <p className="mt-1 text-xs text-zinc-400">
                SX Turbo · Owner: <span className="select-none blur-[3px] text-zinc-300">REDACTED OWNER</span>
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {['PETROL', 'MH01 · Demo RTO', 'On Cash'].map((chip) => (
                <span
                  key={chip}
                  className="rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider text-zinc-300 uppercase"
                >
                  {chip}
                </span>
              ))}
            </div>
          </div>

          <Link
            to="/signin?redirect=/osint"
            className="btn-crimson btn-shimmer inline-flex shrink-0 items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold text-white"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Try With {freeSignupTokens} Free Tokens
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* 4-tile sample specs */}
        <div className="mt-6 grid grid-cols-2 overflow-hidden rounded-2xl border border-white/[0.08] bg-black/40 sm:grid-cols-4">
          {[
            { label: 'Displacement', value: '1,498 cc' },
            { label: 'Model Year', value: '2024' },
            { label: 'Owner Serial', value: '#1' },
            { label: 'Capacity', value: '5 Seats' },
          ].map((s, i) => (
            <div
              key={s.label}
              className={`px-4 py-3 ${i % 2 === 1 ? 'border-l border-white/[0.07]' : ''} ${
                i >= 2 ? 'border-t border-white/[0.07] sm:border-t-0 sm:border-l' : ''
              }`}
            >
              <p className="font-mono text-[9.5px] tracking-[0.14em] text-zinc-500 uppercase">
                {s.label}
              </p>
              <p className="mt-1 font-display text-lg font-bold text-white tabular-nums">
                {s.value}
              </p>
            </div>
          ))}
        </div>

        {/* Sample Policy Expiry Bar */}
        <div className="mt-4 rounded-2xl border border-white/[0.08] bg-black/35 px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-zinc-300 uppercase">
              <ShieldCheck className="h-3.5 w-3.5 text-zinc-200" />
              OD Policy Expiry · DD/MM/YYYY
            </span>
            <span className="font-mono font-bold text-white">214 days remaining</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
            <div className="h-full w-[58%] rounded-full bg-gradient-to-r from-red-500 via-rose-300 to-white" />
          </div>
        </div>
      </div>
    </motion.div>
  );
}
