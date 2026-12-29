import { useEffect, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import Lenis from 'lenis';
import { LightRays } from '../effects/LightRays';
import { EmberParticles } from '../effects/EmberParticles';
import { CursorAura } from '../effects/CursorAura';
import { ScrollProgressRing } from '../effects/ScrollProgressRing';
import { setLenisInstance } from '../../utils/scrollLock';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { MobileDock } from './MobileDock';
import { SupportFab } from './SupportFab';
import { PreferencesModal } from './PreferencesModal';
import { CommandPalette } from './CommandPalette';
import { Lightbox } from './Lightbox';
import { AnnouncementOverlay } from '../ui/AnnouncementOverlay';
import { MaintenanceOverlay } from '../ui/MaintenanceOverlay';
import { BrandPreloader } from '../effects/BrandPreloader';

export function AppShell({ children }: { children: ReactNode }) {
  const { pathname, hash } = useLocation();
  const isAuthPage = pathname === '/signin';

  // Smooth scrolling via Lenis
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
      touchMultiplier: 1.4,
    });
    setLenisInstance(lenis);

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      setLenisInstance(null);
      lenis.destroy();
    };
  }, []);

  // Scroll to top or hash section on navigation
  useEffect(() => {
    if (hash) {
      const target = document.querySelector(hash);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return (
    <div className="relative min-h-screen bg-[#0a0000] text-zinc-100">
      {/* Persistent obsidian-crimson atmospheric layers */}
      <div className="blaze-backdrop pointer-events-none fixed inset-0 z-0" aria-hidden="true" />
      <div className="blaze-grid pointer-events-none fixed inset-0 z-0" aria-hidden="true" />
      <LightRays />
      <EmberParticles />
      <CursorAura />
      <div className="blaze-grain pointer-events-none fixed inset-0 z-0" aria-hidden="true" />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[950] focus:rounded-full focus:border focus:border-red-500/60 focus:bg-[#120407] focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-white focus:shadow-[0_0_24px_rgba(239,68,68,0.5)] focus:outline-none"
      >
        Skip to main content
      </a>

      <Navbar />

      <main id="main-content" className="relative z-10 min-h-[calc(100vh-140px)] focus:outline-none">
        <motion.div
          key={pathname}
          initial={{ opacity: 0.92, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        >
          {children}
        </motion.div>
      </main>

      {!isAuthPage && <Footer />}
      <MobileDock />
      <ScrollProgressRing />
      <SupportFab />
      <PreferencesModal />
      <CommandPalette />
      <AnnouncementOverlay />
      <MaintenanceOverlay />
      <BrandPreloader />
      <Lightbox />
    </div>
  );
}
