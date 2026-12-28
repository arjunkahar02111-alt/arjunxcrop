import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Clock,
  Globe2,
  Headset,
  RefreshCcw,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { SpotlightCard } from '../effects/SpotlightCard';
import { MagneticButton } from '../effects/MagneticButton';

/** High-trust guarantee callout + 4-pillar buyer confidence strip. */
export function GuaranteeShowcase() {
  const pillars = [
    {
      icon: RefreshCcw,
      title: '100% On-Time Guarantee',
      body: 'If a confirmed digital order is not delivered within its promised window, you qualify for a full refund.',
      highlight: true,
    },
    {
      icon: Zap,
      title: 'Instant Dashboard Delivery',
      body: 'License keys are generated and saved to your account dashboard the second checkout completes.',
    },
    {
      icon: Globe2,
      title: 'Live FX Pricing',
      body: 'Preview real-time converted prices across 10 currencies with authoritative server-verified totals.',
    },
    {
      icon: Headset,
      title: 'Direct Human Support',
      body: 'Speak directly with the team on Discord or email for setup help, upgrades, and claim reviews.',
    },
  ];

  return (
    <section id="guarantee" className="relative mx-auto max-w-6xl scroll-mt-24 px-5 py-16 sm:px-8">
      {/* Flagship Money-Back Banner */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.5 }}
        className="auth-beam-card"
      >
        <div className="auth-beam-card-inner relative overflow-hidden p-7 sm:p-10">
          <div
            className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-red-600/22 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative z-10 flex flex-col items-start justify-between gap-7 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-[11px] font-bold tracking-[0.18em] text-emerald-300 uppercase">
                <ShieldCheck className="h-3.5 w-3.5" />
                Buyer Protection
              </div>

              <h2 className="font-display mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                On-Time Delivery. <span className="blaze-text-gradient">Money-Back Guarantee.</span>
              </h2>

              <p className="mt-3 text-sm leading-relaxed text-zinc-300 sm:text-base">
                Every confirmed digital order is backed by our on-time fulfillment promise. If your
                order isn&apos;t delivered within the stated window, reach out with your order ID for a
                full refund — no runaround, no hidden hoops.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-5 text-xs font-medium text-zinc-400">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-red-400" />
                  Clear delivery windows
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-red-400" />
                  Zero hidden fees
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Headset className="h-3.5 w-3.5 text-red-400" />
                  Direct claim resolution
                </span>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-3">
              <MagneticButton>
                <Link
                  to="/products"
                  className="btn-crimson btn-shimmer inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-white"
                >
                  Explore Solutions
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </MagneticButton>
              <Link
                to="/terms#sec-05"
                className="rounded-full border border-white/14 bg-white/[0.04] px-5 py-3 text-sm font-semibold text-zinc-200 transition hover:border-red-500/45 hover:text-white"
              >
                Guarantee Terms
              </Link>
            </div>
          </div>
        </div>
      </motion.div>

      {/* 4-pillar trust grid */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {pillars.map((item, idx) => {
          const Icon = item.icon;
          return (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.42, delay: idx * 0.06 }}
              className="h-full"
            >
              <SpotlightCard
                className={`flex h-full flex-col p-5 ${
                  item.highlight ? 'border-red-500/35 bg-red-500/[0.05]' : ''
                }`}
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-red-500/25 bg-red-500/12 text-red-400">
                  <Icon className="h-4 w-4" />
                </span>
                <h3 className="mt-4 text-sm font-bold text-white">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">{item.body}</p>
              </SpotlightCard>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
