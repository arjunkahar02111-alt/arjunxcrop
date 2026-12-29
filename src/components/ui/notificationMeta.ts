import {
  AlertTriangle,
  CheckCircle2,
  Flame,
  Info,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import type { NotificationDisplayType, NotificationTone } from '../../lib/api';

export interface ToneStyle {
  label: string;
  icon: LucideIcon;
  badgeText: string;
  badgeBg: string;
  badgeBorder: string;
  iconColor: string;
  orbColor: string;
  accentLine: string;
  buttonBg: string;
}

export const TONE_STYLES: Record<NotificationTone, ToneStyle> = {
  promo: {
    label: 'Crimson / Promo',
    icon: Flame,
    badgeText: 'text-red-200',
    badgeBg: 'bg-red-500/16',
    badgeBorder: 'border-red-500/40',
    iconColor: 'text-red-400',
    orbColor: 'bg-red-600/28',
    accentLine: 'from-red-600 via-rose-400 to-red-600',
    buttonBg: 'btn-crimson btn-shimmer text-white',
  },
  info: {
    label: 'Info',
    icon: Info,
    badgeText: 'text-zinc-200',
    badgeBg: 'bg-white/[0.08]',
    badgeBorder: 'border-white/20',
    iconColor: 'text-zinc-200',
    orbColor: 'bg-zinc-400/16',
    accentLine: 'from-zinc-400 via-white to-zinc-400',
    buttonBg: 'bg-white text-zinc-950 hover:bg-zinc-200',
  },
  success: {
    label: 'Success',
    icon: CheckCircle2,
    badgeText: 'text-emerald-200',
    badgeBg: 'bg-emerald-500/16',
    badgeBorder: 'border-emerald-500/35',
    iconColor: 'text-emerald-400',
    orbColor: 'bg-emerald-500/20',
    accentLine: 'from-emerald-600 via-emerald-300 to-emerald-600',
    buttonBg: 'bg-emerald-500 text-zinc-950 hover:bg-emerald-400',
  },
  warning: {
    label: 'Warning',
    icon: AlertTriangle,
    badgeText: 'text-amber-200',
    badgeBg: 'bg-amber-500/16',
    badgeBorder: 'border-amber-500/35',
    iconColor: 'text-amber-400',
    orbColor: 'bg-amber-500/20',
    accentLine: 'from-amber-600 via-amber-300 to-amber-600',
    buttonBg: 'bg-amber-400 text-zinc-950 hover:bg-amber-300',
  },
  urgent: {
    label: 'Urgent',
    icon: Sparkles,
    badgeText: 'text-rose-100',
    badgeBg: 'bg-rose-600/26',
    badgeBorder: 'border-rose-400/55',
    iconColor: 'text-rose-300',
    orbColor: 'bg-rose-600/34',
    accentLine: 'from-rose-600 via-white to-red-600',
    buttonBg: 'btn-crimson btn-shimmer text-white',
  },
};

export const DISPLAY_TYPE_LABELS: Record<NotificationDisplayType, string> = {
  popup: 'Pop-Up Modal',
  banner: 'Top Banner',
  bell: 'Bell Inbox',
  toast: 'Live Toast',
};

export function isExternalHref(url: string): boolean {
  return /^https?:\/\//i.test(url.trim());
}

export function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(iso).toLocaleDateString();
}
