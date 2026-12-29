import { motion } from 'framer-motion';

/** Concentric obsidian-crimson radar sweep animation rendered during live OSINT lookups. */
export function RadarScanOverlay({ plate, stageLabel }: { plate: string; stageLabel: string }) {
  return (
    <div className="relative mt-6 overflow-hidden rounded-3xl border border-red-500/25 bg-[#0d0204]/90 p-7 sm:p-9">
      <div className="corp-laser-line absolute inset-x-0 top-0 h-[1.5px]" aria-hidden="true" />
      <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-between">
        <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
          {/* Concentric rings */}
          <span className="absolute inset-0 rounded-full border border-red-500/25" />
          <span className="absolute inset-3.5 rounded-full border border-red-500/30" />
          <span className="absolute inset-7 rounded-full border border-red-500/35" />

          {/* Sweeping conic radar beam */}
          <motion.span
            animate={{ rotate: 360 }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-0 rounded-full"
            style={{
              background:
                'conic-gradient(from 0deg, rgba(239,68,68,0.42) 0deg, rgba(239,68,68,0.08) 55deg, transparent 85deg, transparent 360deg)',
            }}
          />

          {/* Pulsing center blip */}
          <motion.span
            animate={{ scale: [0.9, 1.35, 0.9], opacity: [0.7, 1, 0.7] }}
            transition={{ duration: 1.4, repeat: Infinity }}
            className="relative z-10 h-2.5 w-2.5 rounded-full bg-red-400 shadow-[0_0_16px_rgba(248,113,113,0.95)]"
          />
        </div>

        <div className="min-w-0 flex-1 text-center sm:text-left">
          <span className="inline-flex items-center gap-2 font-mono text-[10px] font-bold tracking-[0.22em] text-red-400 uppercase">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
            Active Registry Scan
          </span>
          <p className="font-display mt-2 text-2xl font-extrabold tracking-[0.14em] text-white sm:text-3xl">
            {plate}
          </p>
          <p className="mt-1.5 font-mono text-xs text-zinc-400">{stageLabel}</p>
          <div className="mt-4 h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
            <motion.div
              animate={{ x: ['-100%', '100%'] }}
              transition={{ duration: 1.35, repeat: Infinity, ease: 'easeInOut' }}
              className="h-full w-1/2 rounded-full bg-gradient-to-r from-transparent via-red-400 to-transparent"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
