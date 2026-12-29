import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import { SITE_CONFIG } from '../data/siteConfig';
import { setPageMeta } from '../utils/seo';

interface ReleaseEntry {
  version: string;
  date: string;
  title: string;
  tag: 'Feature' | 'Platform' | 'Security' | 'UX';
  notes: string[];
}

const RELEASES: ReleaseEntry[] = [
  {
    version: 'v2.9',
    date: 'Dec 2026',
    title: 'Growth Suite, Coupons, Support Tickets & Cinematic FX',
    tag: 'Feature',
    notes: [
      'Server-verified promo coupon engine in Cart, Checkout & Admin Console.',
      'In-app Support & Custom Quote Ticket Desk with Discord alerts and automatic reply notifications.',
      'User referral program awarding bonus OSINT tokens to both members.',
      'Live Maintenance Mode switch & dynamic token economy controls in Admin Settings.',
      'First-session brand preloader, scroll-linked hero parallax, section progress rail, radar scan animation, and opt-in UI sound.',
    ],
  },
  {
    version: 'v2.8',
    date: 'Dec 2026',
    title: 'Admin Broadcasts, Personal DMs & Animated Pop-Ups',
    tag: 'Feature',
    notes: [
      'MongoDB-synced Admin Broadcast Studio with real-time live preview.',
      'Send global or single-user Pop-Up Modals, Top Banners, Bell Inbox messages, and Live Toasts.',
      'Read & dismiss analytics, Pause/Resume controls, auto-expiry, and safe CTA routing.',
    ],
  },
  {
    version: 'v2.7',
    date: 'Dec 2026',
    title: 'Code Splitting, Vehicle Compare Mode & Member History',
    tag: 'UX',
    notes: [
      'Route-level lazy loading reduced initial main bundle by 33%.',
      'Side-by-side vehicle comparison matrix and `?plate=` pre-fill support.',
      '⌘K Command Palette direct vehicle plate jump and mobile OSINT dock shortcut.',
      'Cross-device OSINT search history in /dashboard plus admin CSV exports.',
    ],
  },
  {
    version: 'v2.6',
    date: 'Dec 2026',
    title: 'Vehicle Registration OSINT & Token Wallet',
    tag: 'Platform',
    notes: [
      'Direct JSON registry proxy with live Wikimedia model imagery and click-to-zoom lightbox.',
      'Free signup token allocation, token purchase requests, and admin reminder notifications.',
      'Executive Print / PDF dossier layout and real DD/MM/YYYY policy validity tracking.',
    ],
  },
  {
    version: 'v2.5',
    date: 'Dec 2026',
    title: 'MongoDB Atlas Sync & Security Hardening',
    tag: 'Security',
    notes: [
      'Full MongoDB Atlas persistence across users, sessions, orders, licenses, and audit logs.',
      'Helmet CSP, HSTS, CSRF origin verification, rate-limiting, and HMAC-signed session cookies.',
    ],
  },
];

export function ChangelogPage() {
  useEffect(() => {
    setPageMeta(
      `Changelog — ${SITE_CONFIG.brandFull}`,
      `Track shipped releases, platform upgrades, and engineering updates across ${SITE_CONFIG.brandFull}.`
    );
  }, []);

  return (
    <section className="mx-auto max-w-4xl px-5 pt-32 pb-24 sm:px-8 sm:pt-36">
      <div className="text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-red-500/30 bg-red-500/10 px-3.5 py-1 font-mono text-[11px] font-bold tracking-[0.2em] text-red-300 uppercase">
          <Sparkles className="h-3.5 w-3.5" />
          Release Log
        </span>
        <h1 className="font-display mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
          What we&apos;ve <span className="blaze-text-gradient">shipped</span>
        </h1>
        <p className="mx-auto mt-3 max-w-lg text-sm text-zinc-400">
          Every major platform release, security upgrade, and interface refinement across{' '}
          {SITE_CONFIG.brandFull}.
        </p>
      </div>

      <div className="relative mt-14 space-y-8 pl-6 before:absolute before:inset-y-2 before:left-[7px] before:w-px before:bg-gradient-to-b before:from-red-500/80 before:via-white/15 before:to-transparent sm:pl-9">
        {RELEASES.map((rel, i) => (
          <motion.article
            key={rel.version}
            initial={{ opacity: 0.92, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.35, delay: i * 0.04 }}
            className="blaze-glass relative rounded-3xl p-6 sm:p-7"
          >
            <span
              className="absolute top-7 -left-[25px] h-3.5 w-3.5 rounded-full border-2 border-red-400 bg-[#0a0000] shadow-[0_0_14px_rgba(239,68,68,0.85)] sm:-left-[37px]"
              aria-hidden="true"
            />
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-full border border-red-500/35 bg-red-500/14 px-2.5 py-0.5 font-mono text-[11px] font-bold text-red-200">
                {rel.version}
              </span>
              <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-300 uppercase">
                {rel.tag}
              </span>
              <span className="font-mono text-xs text-zinc-500">{rel.date}</span>
            </div>

            <h2 className="font-display mt-3 text-xl font-bold text-white sm:text-2xl">
              {rel.title}
            </h2>
            <ul className="mt-4 space-y-2 text-sm leading-relaxed text-zinc-300">
              {rel.notes.map((note) => (
                <li key={note} className="flex items-start gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-red-400" />
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          </motion.article>
        ))}
      </div>

      <div className="mt-12 text-center">
        <Link
          to="/products"
          className="btn-crimson btn-shimmer inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-bold text-white"
        >
          Explore Live Platform
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}
