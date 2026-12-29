import { Link, useLocation } from 'react-router-dom';
import { ShieldAlert, Wrench } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { SITE_CONFIG } from '../../data/siteConfig';

export function MaintenanceOverlay() {
  const { appConfig, user } = useAuth();
  const { pathname } = useLocation();

  if (!appConfig.maintenanceMode) return null;

  // Admins always bypass maintenance mode, with a slim top reminder strip
  if (user?.role === 'admin') {
    return (
      <div className="fixed right-4 bottom-4 z-[850] inline-flex items-center gap-2 rounded-full border border-amber-400/45 bg-[#1b1102]/95 px-4 py-2 text-[11px] font-bold text-amber-200 shadow-2xl backdrop-blur-xl">
        <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />
        Maintenance Mode is ON (Admin bypass active)
      </div>
    );
  }

  // Always let people reach /signin so admins can log in
  if (pathname === '/signin') return null;

  return (
    <div className="fixed inset-0 z-[960] flex items-center justify-center bg-[#060001] px-5 text-center text-zinc-100">
      <div className="blaze-backdrop pointer-events-none fixed inset-0 z-0" aria-hidden="true" />
      <div className="blaze-grid pointer-events-none fixed inset-0 z-0 opacity-60" aria-hidden="true" />
      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-white/[0.12] bg-[#100306]/95 p-8 shadow-[0_32px_90px_-20px_rgba(0,0,0,0.95)] backdrop-blur-2xl">
        <div className="corp-laser-line absolute inset-x-0 top-0 h-[1.5px]" aria-hidden="true" />
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-red-500/35 bg-red-500/14 text-red-400 shadow-[0_0_30px_-8px_rgba(239,68,68,0.85)]">
          <Wrench className="h-6 w-6" />
        </span>
        <p className="mt-5 font-mono text-[10.5px] font-bold tracking-[0.3em] text-red-400 uppercase">
          {SITE_CONFIG.brandUpper}
        </p>
        <h1 className="font-display mt-2 text-2xl font-extrabold text-white sm:text-3xl">
          Scheduled Maintenance
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-zinc-400">
          {appConfig.maintenanceMessage ||
            'We are deploying a scheduled upgrade to improve speed and reliability. Back online shortly.'}
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <a
            href={SITE_CONFIG.discordInvite}
            target="_blank"
            rel="noreferrer"
            className="btn-crimson btn-shimmer rounded-full px-6 py-2.5 text-xs font-bold text-white"
          >
            Join Discord for Updates
          </a>
          <Link
            to="/signin"
            className="rounded-full border border-white/12 bg-white/[0.04] px-5 py-2.5 text-xs font-semibold text-zinc-300 transition hover:border-red-500/45 hover:text-white"
          >
            Admin Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
