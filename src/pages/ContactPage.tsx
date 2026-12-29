import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Globe, Headset, Mail, Users } from 'lucide-react';
import { SITE_CONFIG } from '../data/siteConfig';
import { useStore } from '../context/StoreContext';
import { SpotlightCard } from '../components/effects/SpotlightCard';
import { setPageMeta } from '../utils/seo';

export function ContactPage() {
  const { discordInfo } = useStore();

  useEffect(() => {
    setPageMeta(
      `Contact — ${SITE_CONFIG.brandFull}`,
      'Reach ArjunXCorporation directly through our verified Discord server, support email, and official portfolio.'
    );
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

      {/* Live Discord Community Showcase (real counts from Discord Invite API) */}
      {discordInfo?.ok && (
        <SpotlightCard className="mt-10 flex flex-col items-start justify-between gap-4 border-indigo-500/30 bg-gradient-to-r from-[#5865F2]/14 via-[#120508]/80 to-red-600/10 p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="flex items-center gap-4">
            {discordInfo.iconUrl ? (
              <img
                src={discordInfo.iconUrl}
                alt={discordInfo.name || 'Discord Server'}
                className="h-14 w-14 shrink-0 rounded-2xl border border-white/15 object-cover shadow-[0_0_24px_-8px_rgba(88,101,242,0.85)]"
              />
            ) : (
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-indigo-500/35 bg-indigo-500/15 text-indigo-300">
                <Users className="h-6 w-6" />
              </span>
            )}
            <div>
              <p className="text-[10.5px] font-bold tracking-[0.2em] text-indigo-300 uppercase">
                Live Discord Community
              </p>
              <h2 className="mt-0.5 font-display text-xl font-bold text-white">
                {discordInfo.name || 'Discord Server'}
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-zinc-300">
                {discordInfo.onlineCount != null && (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                    <strong className="text-white tabular-nums">
                      {discordInfo.onlineCount.toLocaleString('en-US')}
                    </strong>{' '}
                    online
                  </span>
                )}
                {discordInfo.memberCount != null && (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-zinc-500" />
                    <strong className="text-white tabular-nums">
                      {discordInfo.memberCount.toLocaleString('en-US')}
                    </strong>{' '}
                    members
                  </span>
                )}
              </div>
            </div>
          </div>

          <a
            href={discordInfo.inviteUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#5865F2] px-5 py-2.5 text-xs font-bold text-white shadow-[0_10px_26px_-10px_rgba(88,101,242,0.9)] transition hover:-translate-y-0.5 hover:brightness-110"
          >
            Join Server <ArrowUpRight className="h-4 w-4" />
          </a>
        </SpotlightCard>
      )}

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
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
