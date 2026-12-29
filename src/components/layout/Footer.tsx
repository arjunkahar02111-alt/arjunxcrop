import { Link } from 'react-router-dom';
import { Globe, Mail, Users } from 'lucide-react';
import { WarpText } from '../effects/WarpText';
import { SITE_CONFIG } from '../../data/siteConfig';

export function Footer() {
  const columns = [
    {
      heading: 'Platform',
      links: [
        { label: 'All Solutions', to: '/products' },
        { label: 'OSINT Services', to: '/osint' },
      ],
    },
    {
      heading: 'Company',
      links: [
        { label: 'About Us', to: '/about' },
        { label: 'Changelog', to: '/changelog' },
        { label: 'Contact Us', to: '/contact' },
        { label: 'Reviews', to: '/#reviews' },
      ],
    },
    {
      heading: 'Legal',
      links: [
        { label: 'Terms of Service', to: '/terms' },
        { label: 'OSINT Terms', to: '/osint-terms' },
        { label: 'Reseller Terms', to: '/reseller-terms' },
        { label: 'Privacy Policy', to: '/privacy' },
      ],
    },
    {
      heading: 'Help',
      links: [
        { label: 'FAQ', to: '/faq' },
        { label: 'OSINT Docs', to: '/osint-docs' },
        { label: 'Community Rules', to: '/rules' },
        { label: 'Client Rules', to: '/client-rules' },
      ],
    },
  ];

  const socials = [
    { label: 'Discord', href: SITE_CONFIG.discordInvite, icon: Users },
    { label: 'Email', href: `mailto:${SITE_CONFIG.email}`, icon: Mail },
    { label: 'Portfolio', href: SITE_CONFIG.portfolioUrl, icon: Globe },
  ];

  return (
    <footer className="relative z-10 mt-20 border-t border-white/[0.06] bg-gradient-to-b from-transparent to-[#050000]/90 pt-14 pb-28 md:pb-12">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Interactive WarpText wordmark + verified contact links */}
          <div className="lg:col-span-5">
            <Link to="/" className="inline-block max-w-full" aria-label={SITE_CONFIG.brandUpper}>
              <WarpText text={SITE_CONFIG.brandUpper} className="-ml-1" />
            </Link>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-zinc-400">
              {SITE_CONFIG.tagline}. Digital suites, automation engines, and bespoke UI/UX crafted by Arjun Kahar.
            </p>
            <div className="mt-5 flex items-center gap-2.5">
              {socials.map((item) => {
                const Icon = item.icon;
                const isMail = item.href.startsWith('mailto:');
                return (
                  <a
                    key={item.label}
                    href={item.href}
                    target={isMail ? undefined : '_blank'}
                    rel={isMail ? undefined : 'noreferrer'}
                    aria-label={item.label}
                    title={item.label}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.09] bg-white/[0.03] text-zinc-400 transition-all duration-200 hover:-translate-y-0.5 hover:border-red-500/45 hover:bg-red-500/12 hover:text-white hover:shadow-[0_0_18px_-4px_rgba(239,68,68,0.6)]"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                );
              })}
            </div>
          </div>

          {/* Link columns */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-7 lg:justify-items-end">
            {columns.map((col) => (
              <div key={col.heading} className="min-w-[115px]">
                <h3 className="text-xs font-semibold tracking-[0.18em] text-zinc-200 uppercase">
                  {col.heading}
                </h3>
                <ul className="mt-4 space-y-2.5">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      {link.to.includes('#') ? (
                        <a
                          href={link.to}
                          className="text-sm text-zinc-400 transition-colors duration-200 hover:text-red-400"
                        >
                          {link.label}
                        </a>
                      ) : (
                        <Link
                          to={link.to}
                          className="text-sm text-zinc-400 transition-colors duration-200 hover:text-red-400"
                        >
                          {link.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Hairline crimson gradient divider */}
        <div
          className="my-10 h-px w-full"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(239,68,68,0.45) 50%, transparent 100%)',
          }}
        />

        <div className="flex flex-col items-center justify-between gap-3 text-xs tracking-[0.14em] text-zinc-500 uppercase sm:flex-row md:pr-20">
          <p>
            © {SITE_CONFIG.year} {SITE_CONFIG.brandUpper}. ALL RIGHTS RESERVED.
          </p>
          <a
            href={SITE_CONFIG.portfolioUrl}
            target="_blank"
            rel="noreferrer"
            className="text-zinc-400 underline decoration-white/15 underline-offset-4 transition-colors hover:text-red-400 hover:decoration-red-400"
          >
            By Arjun Kahar
          </a>
        </div>
      </div>
    </footer>
  );
}
