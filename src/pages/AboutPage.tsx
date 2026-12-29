import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { ABOUT_STATS, SITE_CONFIG } from '../data/siteConfig';
import { SpotlightCard } from '../components/effects/SpotlightCard';
import { setPageMeta } from '../utils/seo';

function CountUpValue({
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
}) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const duration = 1100;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(value * eased);
      if (progress < 1) rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value]);

  const formatted =
    decimals > 0
      ? display.toFixed(decimals)
      : Math.round(display).toLocaleString('en-US');

  return (
    <span className="tabular-nums">
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

export function AboutPage() {
  useEffect(() => {
    setPageMeta(
      `About — ${SITE_CONFIG.brandFull}`,
      `Learn how ${SITE_CONFIG.brandFull} engineers high-contrast digital suites, automation tools, and transparent support.`
    );
  }, []);

  return (
    <section className="mx-auto max-w-6xl px-5 pt-32 pb-20 sm:px-8 sm:pt-36">
      <div className="mx-auto max-w-3xl text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-red-500/25 bg-red-500/10 px-3.5 py-1 text-[11px] font-bold tracking-[0.2em] text-red-300 uppercase">
          Established {SITE_CONFIG.establishedYear}
        </span>

        <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
          <span className="blaze-text-gradient">Built for craft.</span>
          <br />
          Engineered to scale.
        </h1>

        <p className="mt-5 text-base leading-relaxed text-zinc-400">
          {SITE_CONFIG.brandFull} brings together high-contrast design, automation engineering, predictable
          releases, and 24/7 developer support inside one cohesive digital ecosystem.
        </p>
      </div>

      {/* 4 animated stat cards */}
      <div className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {ABOUT_STATS.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: i * 0.08 }}
          >
            <SpotlightCard className="p-6 text-center">
              <p className="font-display text-3xl font-extrabold text-white sm:text-4xl">
                <CountUpValue
                  value={stat.value}
                  suffix={stat.suffix}
                  decimals={stat.decimals}
                />
              </p>
              <p className="mt-2 text-xs font-semibold tracking-[0.14em] text-zinc-400 uppercase">
                {stat.label}
              </p>
            </SpotlightCard>
          </motion.div>
        ))}
      </div>

      {/* Values strip */}
      <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
        {[
          {
            icon: Users,
            title: 'Community First',
            text: 'Every update and interface improvement reflects real member feedback gathered daily.',
          },
          {
            icon: ShieldCheck,
            title: 'Clarity & Policies',
            text: 'Clear terms, honest uptime metrics, and straightforward licensing & seat transfer docs.',
          },
          {
            icon: Sparkles,
            title: 'Obsessive Polish',
            text: 'From smooth shader lighting to accessible mobile navigation, craft guides every pixel.',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <SpotlightCard key={item.title} className="p-6">
              <Icon className="h-5 w-5 text-red-400" />
              <h2 className="mt-4 text-lg font-bold text-white">{item.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">{item.text}</p>
            </SpotlightCard>
          );
        })}
      </div>

      <div className="mt-12 text-center">
        <Link
          to="/products"
          className="btn-crimson btn-shimmer inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-bold text-white"
        >
          Explore Catalog <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}
