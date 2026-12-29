import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Copy,
  CornerDownLeft,
  Globe2,
  HelpCircle,
  Home,
  Info,
  Languages,
  LayoutDashboard,
  Mail,
  Scale,
  Search,
  SearchCheck,
  Shield,
  ShoppingBag,
  Sparkles,
  User,
  Users,
  X,
} from 'lucide-react';
import { FAQ_ITEMS, PRODUCTS, SITE_CONFIG } from '../../data/siteConfig';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import { usePageScrollLock } from '../../utils/scrollLock';

interface CommandItem {
  id: string;
  group: 'Pages' | 'Solutions' | 'Actions' | 'Docs & Legal' | 'FAQ';
  label: string;
  hint?: string;
  keywords?: string;
  icon: typeof Home;
  thumb?: string;
  meta?: string;
  run: () => void;
}

export function CommandPalette() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { format, openPrefs, discordInfo, commandOpen, setCommandOpen } = useStore();
  const { showToast } = useToast();

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Global Cmd/Ctrl + K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen(!commandOpen);
      } else if (e.key === 'Escape' && commandOpen) {
        e.preventDefault();
        setCommandOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [commandOpen, setCommandOpen]);

  usePageScrollLock(commandOpen);

  // Reset search & autofocus input when opened
  useEffect(() => {
    if (!commandOpen) {
      setQuery('');
      setActiveIndex(0);
      return;
    }
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => {
      window.clearTimeout(focusTimer);
    };
  }, [commandOpen]);

  const items = useMemo<CommandItem[]>(() => {
    const go = (to: string) => () => {
      setCommandOpen(false);
      navigate(to);
    };

    const copyText = (value: string, label: string) => () => {
      setCommandOpen(false);
      navigator.clipboard
        ?.writeText(value)
        .then(() => {
          showToast({ title: `${label} copied`, description: value, variant: 'success' });
        })
        .catch(() => {
          showToast({ title: label, description: value, variant: 'info' });
        });
    };

    const discordLabel =
      discordInfo?.onlineCount != null
        ? `Join Discord · ${discordInfo.onlineCount} online`
        : 'Join Discord Community';

    const basePages: CommandItem[] = [
      { id: 'pg-home', group: 'Pages', label: 'Home', hint: 'Main landing page', icon: Home, run: go('/') },
      { id: 'pg-products', group: 'Pages', label: 'Solutions Catalog', hint: 'Browse all suites', icon: Sparkles, run: go('/products') },
      { id: 'pg-osint', group: 'Pages', label: 'OSINT Services', hint: 'Authorized research hub', icon: SearchCheck, run: go('/osint') },
      { id: 'pg-about', group: 'Pages', label: 'About ArjunXCorporation', hint: 'Story & mission', icon: Info, run: go('/about') },
      { id: 'pg-changelog', group: 'Pages', label: 'Changelog & Releases', hint: 'Platform update history', icon: Sparkles, run: go('/changelog') },
      { id: 'pg-faq', group: 'Pages', label: 'FAQ', hint: 'Common questions', icon: HelpCircle, run: go('/faq') },
      { id: 'pg-contact', group: 'Pages', label: 'Contact & Channels', hint: 'Verified support handles', icon: Mail, run: go('/contact') },
      { id: 'pg-cart', group: 'Pages', label: 'Shopping Cart', hint: 'Review selected items', icon: ShoppingBag, run: go('/cart') },
      isAuthenticated
        ? { id: 'pg-dash', group: 'Pages', label: 'Client Dashboard', hint: user?.email, icon: LayoutDashboard, run: go('/dashboard') }
        : { id: 'pg-signin', group: 'Pages', label: 'Sign In / Create Account', hint: 'Access orders & licenses', icon: User, run: go('/signin') },
    ];

    if (user?.role === 'admin') {
      basePages.push({
        id: 'pg-admin',
        group: 'Pages',
        label: 'Admin Console',
        hint: 'Users, orders, licenses & audit',
        icon: Shield,
        run: go('/admin'),
      });
    }

    const productItems: CommandItem[] = PRODUCTS.map((product) => ({
      id: `prod-${product.slug}`,
      group: 'Solutions',
      label: product.name,
      hint: product.category,
      keywords: `${product.shortTag} ${product.description}`,
      icon: Sparkles,
      thumb: product.image,
      meta: format(product.startsFromInr),
      run: go(`/products/${product.slug}`),
    }));

    const actionItems: CommandItem[] = [
      {
        id: 'act-currency',
        group: 'Actions',
        label: 'Switch Currency',
        hint: 'Live FX across 10 currencies',
        keywords: 'price money inr usd eur gbp',
        icon: Globe2,
        run: () => {
          setCommandOpen(false);
          openPrefs('currency');
        },
      },
      {
        id: 'act-lang',
        group: 'Actions',
        label: 'Switch Language',
        hint: '10 supported languages',
        keywords: 'translate locale hindi urdu arabic',
        icon: Languages,
        run: () => {
          setCommandOpen(false);
          openPrefs('language');
        },
      },
      {
        id: 'act-discord',
        group: 'Actions',
        label: discordLabel,
        hint: discordInfo?.name || 'Official Discord server',
        keywords: 'support community chat helpdesk',
        icon: Users,
        run: () => {
          setCommandOpen(false);
          window.open(discordInfo?.inviteUrl || SITE_CONFIG.discordInvite, '_blank', 'noreferrer');
        },
      },
      {
        id: 'act-copy-discord',
        group: 'Actions',
        label: 'Copy Discord Invite',
        hint: SITE_CONFIG.handles.discord,
        icon: Copy,
        run: copyText(SITE_CONFIG.discordInvite, 'Discord invite'),
      },
      {
        id: 'act-copy-email',
        group: 'Actions',
        label: 'Copy Support Email',
        hint: SITE_CONFIG.email,
        icon: Copy,
        run: copyText(SITE_CONFIG.email, 'Email'),
      },
    ];

    const docItems: CommandItem[] = [
      { id: 'doc-terms', group: 'Docs & Legal', label: 'Terms of Service & Guarantee', hint: 'Includes money-back policy', icon: Scale, run: go('/terms') },
      { id: 'doc-guarantee', group: 'Docs & Legal', label: 'On-Time Delivery Guarantee', hint: 'Section 05', keywords: 'refund protection SLA', icon: Shield, run: go('/terms#sec-05') },
      { id: 'doc-osint-terms', group: 'Docs & Legal', label: 'OSINT Terms & AUP', hint: 'Authorized use boundaries', icon: Scale, run: go('/osint-terms') },
      { id: 'doc-osint-docs', group: 'Docs & Legal', label: 'OSINT Documentation', hint: 'Process & reporting guide', icon: BookOpen, run: go('/osint-docs') },
      { id: 'doc-privacy', group: 'Docs & Legal', label: 'Privacy Policy', icon: Scale, run: go('/privacy') },
      { id: 'doc-reseller', group: 'Docs & Legal', label: 'Reseller Terms', icon: Scale, run: go('/reseller-terms') },
    ];

    const faqItems: CommandItem[] = FAQ_ITEMS.slice(0, 8).map((faq) => ({
      id: `faq-${faq.id}`,
      group: 'FAQ',
      label: faq.question,
      hint: faq.category,
      keywords: faq.answer,
      icon: HelpCircle,
      run: go('/faq'),
    }));

    return [...basePages, ...productItems, ...actionItems, ...docItems, ...faqItems];
  }, [navigate, user, isAuthenticated, format, openPrefs, discordInfo, setCommandOpen, showToast]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      // Keep default open view focused & crisp (no wall of FAQs)
      return items.filter((item) => item.group !== 'FAQ');
    }
    const matches = items.filter((item) => {
      const hay = `${item.label} ${item.hint ?? ''} ${item.group} ${item.keywords ?? ''}`.toLowerCase();
      return hay.includes(q);
    });

    // Detect vehicle registration plate queries (e.g. UP26R3009, PB 10 HS 2829)
    const compactPlate = query.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const looksLikePlate =
      compactPlate.length >= 5 &&
      compactPlate.length <= 15 &&
      /^[A-Z]{2}\d{1,2}[A-Z0-9]{1,8}$/.test(compactPlate) &&
      /[A-Z]/.test(compactPlate) &&
      /\d/.test(compactPlate);

    if (looksLikePlate) {
      const plateAction: CommandItem = {
        id: `osint-plate-${compactPlate}`,
        group: 'Actions',
        label: `Lookup Vehicle ${compactPlate} in OSINT`,
        hint: 'Jump straight to Vehicle Registration Console',
        icon: SearchCheck,
        meta: 'OSINT ↗',
        run: () => {
          setCommandOpen(false);
          navigate(`/osint?plate=${encodeURIComponent(compactPlate)}#vehicle-lookup`);
        },
      };
      return [plateAction, ...matches];
    }

    return matches;
  }, [items, query, navigate, setCommandOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  // Keep active row scrolled into view
  useEffect(() => {
    const el = listRef.current?.querySelector(`[data-cmd-index="${activeIndex}"]`);
    if (el && 'scrollIntoView' in el) {
      (el as HTMLElement).scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex]);

  const grouped = useMemo(() => {
    const order: CommandItem['group'][] = ['Solutions', 'Pages', 'Actions', 'Docs & Legal', 'FAQ'];
    const map = new Map<CommandItem['group'], Array<{ item: CommandItem; flatIndex: number }>>();
    filtered.forEach((item, flatIndex) => {
      const arr = map.get(item.group) ?? [];
      arr.push({ item, flatIndex });
      map.set(item.group, arr);
    });
    return order
      .map((group) => ({ group, entries: map.get(group) ?? [] }))
      .filter((section) => section.entries.length > 0);
  }, [filtered]);

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (filtered.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filtered.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      filtered[activeIndex]?.run();
    }
  };

  return (
    <AnimatePresence>
      {commandOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[700] flex items-start justify-center bg-black/72 px-4 pt-[11vh] backdrop-blur-md"
          onClick={() => setCommandOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Quick command palette"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="auth-beam-card w-full max-w-xl shadow-[0_32px_90px_-20px_rgba(0,0,0,0.95)]"
          >
            <div className="auth-beam-card-inner overflow-hidden">
              {/* Search header */}
              <div className="flex items-center gap-3 border-b border-white/[0.08] px-4 py-3.5 sm:px-5">
                <Search className="h-4 w-4 shrink-0 text-red-400" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleInputKeyDown}
                  placeholder="Search pages, solutions, or type a plate (e.g. UP26R3009)..."
                  className="w-full bg-transparent text-sm text-white placeholder-zinc-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setCommandOpen(false)}
                  aria-label="Close command palette"
                  className="rounded-lg border border-white/10 bg-white/[0.04] p-1 text-zinc-400 transition hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Results list */}
              <div
                ref={listRef}
                className="ax-modal-scroll max-h-[54vh] overflow-y-auto overscroll-contain p-2"
                data-lenis-prevent
              >
                {grouped.length === 0 ? (
                  <div className="px-4 py-12 text-center">
                    <p className="text-sm font-medium text-zinc-300">No matches found</p>
                    <p className="mt-1 text-xs text-zinc-500">
                      Try searching for a solution name, currency, OSINT, or guarantee.
                    </p>
                  </div>
                ) : (
                  grouped.map((section) => (
                    <div key={section.group} className="mb-2 last:mb-0">
                      <p className="px-3 py-1.5 text-[10px] font-bold tracking-[0.2em] text-zinc-500 uppercase">
                        {section.group}
                      </p>
                      <div className="space-y-0.5">
                        {section.entries.map(({ item, flatIndex }) => {
                          const active = flatIndex === activeIndex;
                          const Icon = item.icon;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              data-cmd-index={flatIndex}
                              onMouseEnter={() => setActiveIndex(flatIndex)}
                              onClick={item.run}
                              className={`relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                                active ? 'text-white' : 'text-zinc-300 hover:text-white'
                              }`}
                            >
                              {active && (
                                <motion.span
                                  layoutId="cmd-active-row"
                                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                                  className="absolute inset-0 rounded-xl border border-red-500/35 bg-red-500/14"
                                />
                              )}
                              <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-black/50">
                                {item.thumb ? (
                                  <img
                                    src={item.thumb}
                                    alt=""
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <Icon className="h-4 w-4 text-red-400" />
                                )}
                              </div>
                              <div className="relative z-10 min-w-0 flex-1">
                                <p className="truncate text-sm font-medium">{item.label}</p>
                                {item.hint && (
                                  <p className="truncate text-[11px] text-zinc-500">{item.hint}</p>
                                )}
                              </div>
                              {item.meta ? (
                                <span className="relative z-10 shrink-0 font-mono text-xs font-semibold text-zinc-200 tabular-nums">
                                  {item.meta}
                                </span>
                              ) : (
                                active && (
                                  <ArrowRight className="relative z-10 h-3.5 w-3.5 shrink-0 text-red-400" />
                                )
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Footer keyboard hints */}
              <div className="flex items-center justify-between border-t border-white/[0.07] bg-black/30 px-4 py-2 text-[11px] text-zinc-500">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <kbd className="rounded border border-white/10 bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
                      ↑↓
                    </kbd>
                    navigate
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <kbd className="rounded border border-white/10 bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
                      <CornerDownLeft className="inline h-2.5 w-2.5" />
                    </kbd>
                    open
                  </span>
                </div>
                <span className="inline-flex items-center gap-1">
                  <kbd className="rounded border border-white/10 bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
                    Esc
                  </kbd>
                  close
                </span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
