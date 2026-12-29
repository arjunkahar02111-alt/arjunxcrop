import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Clock, Globe2, Headset, Zap } from 'lucide-react';
import { MagneticButton } from '../effects/MagneticButton';

/**
 * Editorial asymmetric guarantee & fulfillment band matching the storefront's
 * obsidian-crimson and liquid-chrome design language.
 */
export function GuaranteeShowcase() {
  const commitments = [
    {
      num: '01',
      icon: Clock,
      title: 'Late-Delivery Refund',
      body: 'Miss the stated fulfillment window on a confirmed order and we refund it in full.',
    },
    {
      num: '02',
      icon: Zap,
      title: 'Instant Key Issue',
      body: 'Licenses land in your account dashboard the moment payment clears.',
    },
    {
      num: '03',
      icon: Globe2,
      title: 'Live FX Pricing',
      body: 'Ten currencies synced live with authoritative server-verified checkout totals.',
    },
    {
      num: '04',
      icon: Headset,
      title: 'Direct Support',
      body: 'Real responses from our team on Discord and email — straight to the fix.',
    },
  ];

  const handleSpotMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--gx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--gy', `${e.clientY - rect.top}px`);
  };

  return (
    <section id="guarantee" className="relative mx-auto max-w-6xl scroll-mt-24 px-5 py-20 sm:px-8">
      {/* Top laser crown divider */}
      <div className="corp-laser-line mb-12 h-[1.5px] w-full rounded-full opacity-80" aria-hidden="true" />

      <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-8">
        {/* Left editorial centerpiece */}
        <motion.div
          initial={{ opacity: 0.92, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="relative flex flex-col justify-between lg:col-span-5"
        >
          {/* Ambient drifting crimson orb behind numeral */}
          <div
            className="ax-orb-breathe pointer-events-none absolute -top-10 -left-14 h-64 w-64 rounded-full bg-red-600/22 blur-[76px]"
            aria-hidden="true"
          />

          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <span className="h-[1.5px] w-7 rounded-full bg-gradient-to-r from-red-500 to-rose-300 shadow-[0_0_12px_rgba(239,68,68,0.8)]" />
              <span className="font-mono text-[11px] font-semibold tracking-[0.28em] text-zinc-400 uppercase">
                Fulfillment Guarantee
              </span>
            </div>

            <div className="mt-5 flex items-baseline gap-3">
              <span className="blaze-text-gradient font-display text-6xl font-extrabold tracking-tighter tabular-nums sm:text-7xl">
                100%
              </span>
              <span className="font-display text-xl font-semibold tracking-tight text-zinc-300 sm:text-2xl">
                money back
              </span>
            </div>

            <h2 className="font-display mt-2 text-3xl leading-[1.08] font-extrabold tracking-tight text-white sm:text-4xl">
              Delivered on time, <span className="text-zinc-400">or refunded.</span>
            </h2>

            <p className="mt-4 max-w-md text-sm leading-relaxed text-zinc-400 sm:text-[15px]">
              If a confirmed order misses its delivery window, send your order ID on Discord or
              email and we refund it in full. Straightforward terms, written right into Section 05.
            </p>
          </div>

          <div className="relative z-10 mt-8 flex flex-wrap items-center gap-4">
            <MagneticButton>
              <Link
                to="/products"
                className="btn-crimson btn-shimmer inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold text-white"
              >
                Explore Catalog
                <ArrowRight className="h-4 w-4" />
              </Link>
            </MagneticButton>
            <Link
              to="/terms#sec-05"
              className="group inline-flex items-center gap-1.5 text-sm font-medium text-zinc-300 transition hover:text-white"
            >
              <span className="border-b border-white/20 pb-0.5 transition group-hover:border-red-400">
                Section 05 Terms
              </span>
              <ArrowUpRight className="h-3.5 w-3.5 text-red-400 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>
        </motion.div>

        {/* Right 2x2 architectural hairline grid */}
        <motion.div
          initial={{ opacity: 0.92, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.45, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
          className="relative overflow-hidden rounded-3xl border border-white/[0.09] bg-[#0b0204]/78 backdrop-blur-2xl lg:col-span-7"
        >
          {/* Subtle top specular hairline */}
          <div
            className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-red-400/55 to-transparent"
            aria-hidden="true"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2">
            {commitments.map((item, idx) => {
              const Icon = item.icon;
              const borderClasses = [
                idx < 3 ? 'border-b border-white/[0.07]' : '',
                idx === 2 ? 'sm:border-b-0' : '',
                idx % 2 === 1 ? 'sm:border-l sm:border-white/[0.07]' : '',
              ]
                .filter(Boolean)
                .join(' ');
              return (
                <div
                  key={item.num}
                  onPointerMove={handleSpotMove}
                  className={`ax-grid-cell group relative flex min-h-[168px] flex-col justify-between overflow-hidden p-6 sm:p-7 ${borderClasses}`}
                >
                  {/* Animated corner notch on hover */}
                  <span
                    className="pointer-events-none absolute top-0 right-0 h-10 w-10 origin-top-right scale-0 border-t border-r border-red-400/75 transition-transform duration-300 group-hover:scale-100"
                    aria-hidden="true"
                  />

                  <div className="relative z-10 flex items-center justify-between">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-red-400 transition-colors duration-300 group-hover:border-red-500/45 group-hover:bg-red-500/12 group-hover:text-red-300">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="font-display text-2xl font-bold tracking-tight text-white/[0.11] transition-colors duration-300 select-none group-hover:text-red-400/45">
                      {item.num}
                    </span>
                  </div>

                  <div className="relative z-10 mt-6">
                    <h3 className="font-display text-[15px] font-bold tracking-tight text-white">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-400 transition-colors duration-300 group-hover:text-zinc-300">
                      {item.body}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
