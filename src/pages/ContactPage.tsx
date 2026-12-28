import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Globe, Headset, Mail, Users } from 'lucide-react';
import { SITE_CONFIG } from '../data/siteConfig';
import { SpotlightCard } from '../components/effects/SpotlightCard';

export function ContactPage() {
  useEffect(() => {
    document.title = `Contact — ${SITE_CONFIG.brandFull}`;
  }, []);

  const channels = [
    {
      name: 'Discord Server',
      handle: SITE_CONFIG.handles.discord,
      href: SITE_CONFIG.discordInvite,
      icon: Users,
      glow: 'hover:border-indigo-500/60 hover:shadow-[0_18px_40px_-16px_rgba(99,102,241,0.55)]',
      iconBg: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30',
    },
    {
      name: 'Support',
      handle: SITE_CONFIG.handles.support,
      href: SITE_CONFIG.discordSupport,
      icon: Headset,
      glow: 'hover:border-red-500/60 hover:shadow-[0_18px_40px_-16px_rgba(239,68,68,0.55)]',
      iconBg: 'bg-red-500/15 text-red-400 border-red-500/30',
    },
    {
      name: 'Email',
      handle: SITE_CONFIG.handles.email,
      href: `mailto:${SITE_CONFIG.email}`,
      icon: Mail,
      glow: 'hover:border-rose-500/60 hover:shadow-[0_18px_40px_-16px_rgba(244,63,94,0.55)]',
      iconBg: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
    },
    {
      name: 'Portfolio',
      handle: SITE_CONFIG.handles.portfolio,
      href: SITE_CONFIG.portfolioUrl,
      icon: Globe,
      glow: 'hover:border-cyan-500/60 hover:shadow-[0_18px_40px_-16px_rgba(6,182,212,0.5)]',
      iconBg: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
    },
  ];

  return (
    <section className="mx-auto max-w-4xl px-5 pt-32 pb-20 sm:px-8 sm:pt-36">
      <div className="text-center">
        <span className="inline-flex items-center rounded-full border border-red-500/25 bg-red-500/10 px-3.5 py-1 text-[11px] font-bold tracking-[0.2em] text-red-300 uppercase">
          Official channels
        </span>
        <h1 className="font-display mt-5 text-3xl font-extrabold tracking-tight text-white uppercase sm:text-5xl">
          Contact <span className="blaze-text-gradient">Us</span>
        </h1>
        <p className="mx-auto mt-3 max-w-lg text-sm text-zinc-400">
          Reach out directly for support, collaborations, updates, and announcements.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {channels.map((ch) => {
          const Icon = ch.icon;
          const isMail = ch.href.startsWith('mailto:');
          return (
            <a
              key={ch.name}
              href={ch.href}
              target={isMail ? undefined : '_blank'}
              rel={isMail ? undefined : 'noreferrer'}
              className="block"
            >
              <SpotlightCard
                className={`group flex items-center justify-between p-5 transition-all duration-300 ${ch.glow}`}
              >
                <div className="flex min-w-0 items-center gap-4">
                  <span
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border ${ch.iconBg}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-white">{ch.name}</h2>
                    <p className="truncate text-xs text-zinc-400">{ch.handle}</p>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
              </SpotlightCard>
            </a>
          );
        })}
      </div>

      <div className="mt-10 flex items-center justify-center gap-4 text-sm text-zinc-400">
        <Link to="/faq" className="transition hover:text-red-400">
          FAQ
        </Link>
        <span className="text-zinc-700">·</span>
        <Link to="/about" className="transition hover:text-red-400">
          Team &amp; Story
        </Link>
      </div>
    </section>
  );
}
