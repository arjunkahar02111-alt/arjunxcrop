import { Headset } from 'lucide-react';
import { SITE_CONFIG } from '../../data/siteConfig';
import { useStore } from '../../context/StoreContext';

export function SupportFab() {
  const { discordInfo } = useStore();
  const label =
    discordInfo?.onlineCount != null
      ? `Discord · ${discordInfo.onlineCount} online`
      : 'Discord Support';

  return (
    <a
      href={discordInfo?.inviteUrl || SITE_CONFIG.discordSupport}
      target="_blank"
      rel="noreferrer"
      className="site-support-root group fixed right-4 bottom-22 z-[390] inline-flex h-12 items-center gap-0 overflow-hidden rounded-full border border-red-500/35 bg-[#120406]/85 px-3.5 text-zinc-100 shadow-[0_14px_34px_-12px_rgba(220,38,38,0.55)] backdrop-blur-xl transition-all duration-300 hover:gap-2.5 hover:border-red-400/70 hover:bg-[#1e060a]/95 hover:pr-4 md:right-6 md:bottom-6"
      aria-label={label}
    >
      <Headset className="h-5 w-5 shrink-0 text-red-400 transition-transform duration-300 group-hover:scale-110 group-hover:text-red-300" />
      <span className="max-w-0 overflow-hidden text-xs font-semibold whitespace-nowrap text-white opacity-0 transition-all duration-300 group-hover:max-w-[165px] group-hover:opacity-100">
        {label}
      </span>
    </a>
  );
}
