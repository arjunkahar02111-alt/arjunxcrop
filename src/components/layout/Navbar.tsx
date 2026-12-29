import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Search, ShoppingBag, User, Volume2, VolumeX } from 'lucide-react';
import { motion, useScroll, useSpring } from 'framer-motion';
import { BrandMark } from '../ui/BrandMark';
import { NotificationBell } from '../ui/NotificationBell';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { isSoundEnabled, playUiSound, setSoundEnabled } from '../../utils/soundEngine';
import { cn } from '../../utils/format';

export function Navbar() {
  const { pathname } = useLocation();
  const { user, isAuthenticated } = useAuth();
  const { currency, cartCount, openPrefs, setCommandOpen, t } = useStore();
  const [scrollRatio, setScrollRatio] = useState(0);
  const [soundOn, setSoundOn] = useState(isSoundEnabled);

  const { scrollYProgress } = useScroll();
  const progressScale = useSpring(scrollYProgress, { stiffness: 180, damping: 28, restDelta: 0.001 });

  useEffect(() => {
    const onScroll = () => {
      const ratio = Math.min(1, Math.max(0, window.scrollY / 110));
      setScrollRatio(ratio);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isAuthPage = pathname === '/signin';

  if (isAuthPage) {
    return (
      <header className="site-header fixed inset-x-0 top-0 z-[400] flex justify-center px-4 pt-5">
        <div className="navbar-pill inline-flex items-center gap-3 rounded-full px-4 py-2">
          <Link to="/" className="transition hover:opacity-90" aria-label="Back to home">
            <BrandMark size="sm" showText={false} />
          </Link>
          <span className="h-4 w-px bg-white/15" aria-hidden="true" />
          <Link
            to="/products"
            className="text-[11px] font-semibold tracking-[0.26em] text-zinc-300 uppercase transition hover:text-white"
          >
            STORE
          </Link>
        </div>
      </header>
    );
  }

  const navItems = [
    { to: '/', label: t.navHome, match: (p: string) => p === '/' },
    { to: '/products', label: t.navProducts, badge: 'NEW', match: (p: string) => p.startsWith('/products') },
    { to: '/osint', label: 'OSINT', match: (p: string) => p.startsWith('/osint') },
    { to: '/about', label: t.navAbout, match: (p: string) => p === '/about' },
    { to: '/faq', label: t.navFaq, match: (p: string) => p === '/faq' },
    { to: '/contact', label: t.navContact, match: (p: string) => p === '/contact' },
  ];

  // Interpolate pill padding, width, and border-radius smoothly as user scrolls
  const padTop = 18 * (1 - scrollRatio);
  const padX = 20 * (1 - scrollRatio);
  const radius = Math.round(28 * (1 - scrollRatio));
  const maxWidth = scrollRatio > 0.92 ? '100%' : `${1152 + scrollRatio * 480}px`;

  return (
    <header
      className="site-header fixed inset-x-0 top-0 z-[400] flex justify-center transition-[opacity,transform] duration-300"
      style={{
        paddingTop: `${padTop}px`,
        paddingLeft: `${padX}px`,
        paddingRight: `${padX}px`,
      }}
    >
      <div
        className="navbar-pill relative flex w-full items-center justify-between px-4 py-2.5 backdrop-blur-2xl sm:px-6 md:grid md:grid-cols-[1fr_auto_1fr]"
        style={{
          maxWidth,
          borderRadius: `${radius}px`,
          borderTopColor: scrollRatio > 0.8 ? 'transparent' : undefined,
          borderLeftColor: scrollRatio > 0.8 ? 'transparent' : undefined,
          borderRightColor: scrollRatio > 0.8 ? 'transparent' : undefined,
          borderBottomColor:
            scrollRatio > 0.5 ? `rgba(255, 255, 255, ${0.06 + scrollRatio * 0.06})` : undefined,
          backgroundColor: `rgba(6, 1, 2, ${0.56 + scrollRatio * 0.38})`,
        }}
      >
        {/* Subtle bottom crimson scroll progress hairline */}
        <motion.div
          style={{ scaleX: progressScale }}
          className="pointer-events-none absolute inset-x-4 bottom-0 h-[1.5px] origin-left rounded-full bg-gradient-to-r from-red-600/0 via-red-500 to-rose-300 opacity-75"
        />

        {/* Left brand */}
        <div className="flex items-center justify-self-start">
          <Link to="/" className="transition hover:opacity-90">
            <BrandMark />
          </Link>
        </div>

        {/* Center navigation links (desktop) */}
        <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
          {navItems.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  'relative rounded-full px-3.5 py-1.5 text-[13.5px] font-medium transition-colors duration-200',
                  active ? 'text-white' : 'text-zinc-300/90 hover:text-white'
                )}
              >
                {active && (
                  <motion.span
                    layoutId="nav-active-pill"
                    transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-full bg-white/[0.08] ring-1 ring-white/10"
                  />
                )}
                <span>{item.label}</span>
                {item.badge && (
                  <span className="nav-new-pill pointer-events-none absolute -top-2.5 -right-2 rounded-full bg-gradient-to-r from-red-600 to-rose-500 px-1.5 py-[1px] text-[9px] font-extrabold tracking-wider text-white shadow-[0_0_12px_rgba(239,68,68,0.75)]">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right utility controls */}
        <div className="flex items-center gap-2 justify-self-end">
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-2.5 text-xs font-medium text-zinc-300 transition hover:border-red-500/40 hover:bg-red-500/12 hover:text-white lg:px-3"
            aria-label="Quick search (Ctrl+K)"
            title="Quick search (Ctrl+K / ⌘K)"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden font-mono text-[10px] tracking-wider text-zinc-400 lg:inline">
              ⌘K
            </span>
          </button>

          <button
            type="button"
            onClick={() => openPrefs('currency')}
            className="inline-flex h-9 min-w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] px-2.5 text-xs font-semibold text-zinc-200 transition hover:border-red-500/40 hover:bg-red-500/12 hover:text-white"
            aria-label={`Currency and language settings (${currency.code})`}
            title={`${currency.code} · Preferences`}
          >
            {currency.symbol.trim()}
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !soundOn;
              setSoundOn(next);
              setSoundEnabled(next);
              if (next) playUiSound('open', true);
            }}
            className={cn(
              'hidden h-9 w-9 items-center justify-center rounded-full border transition sm:inline-flex',
              soundOn
                ? 'border-red-500/45 bg-red-500/15 text-red-300'
                : 'border-white/10 bg-white/[0.04] text-zinc-400 hover:border-white/25 hover:text-white'
            )}
            aria-label={soundOn ? 'Mute UI sound effects' : 'Enable UI sound effects'}
            title={soundOn ? 'UI sounds: ON' : 'UI sounds: OFF'}
          >
            {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>

          <NotificationBell />

          <Link
            to="/cart"
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-zinc-200 transition hover:border-red-500/40 hover:bg-red-500/12 hover:text-white"
            aria-label={`Shopping cart (${cartCount} items)`}
          >
            <ShoppingBag className="h-4 w-4" />
            {cartCount > 0 && (
              <motion.span
                key={cartCount}
                initial={{ scale: 0.5 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white shadow-[0_0_10px_rgba(239,68,68,0.85)]"
              >
                {cartCount}
              </motion.span>
            )}
          </Link>

          <Link
            to={isAuthenticated ? '/dashboard' : '/signin'}
            className={cn(
              'hidden h-9 min-w-9 items-center justify-center rounded-full border text-xs font-bold transition md:inline-flex',
              isAuthenticated
                ? 'border-red-500/50 bg-red-500/18 px-2.5 text-white shadow-[0_0_16px_-6px_rgba(239,68,68,0.8)] hover:bg-red-500/28'
                : 'border-white/10 bg-white/[0.04] text-zinc-200 hover:border-red-500/40 hover:bg-red-500/12 hover:text-white'
            )}
            aria-label={isAuthenticated ? 'Account dashboard' : 'Sign in'}
            title={isAuthenticated ? user?.email : 'Sign in'}
          >
            {isAuthenticated && user ? user.name.slice(0, 2).toUpperCase() : <User className="h-4 w-4" />}
          </Link>
        </div>
      </div>
    </header>
  );
}
