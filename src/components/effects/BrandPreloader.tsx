import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

const SEEN_KEY = 'arjunx.preloader_seen';

/** Fast (~0.85s) first-session brand reveal curtain that splits open into the hero. */
export function BrandPreloader() {
  const [visible, setVisible] = useState(() => {
    try {
      return sessionStorage.getItem(SEEN_KEY) !== '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!visible) return;
    try {
      sessionStorage.setItem(SEEN_KEY, '1');
    } catch {
      // ignore
    }
    const timer = window.setTimeout(() => setVisible(false), 880);
    return () => window.clearTimeout(timer);
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="ax-preloader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } }}
          className="pointer-events-none fixed inset-0 z-[990] flex flex-col items-center justify-center overflow-hidden bg-[#060001]"
          aria-hidden="true"
        >
          {/* Top & bottom curtains */}
          <motion.div
            initial={{ y: 0 }}
            exit={{ y: '-100%' }}
            transition={{ duration: 0.52, ease: [0.76, 0, 0.24, 1] }}
            className="absolute inset-x-0 top-0 h-1/2 bg-[#060001]"
          />
          <motion.div
            initial={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: 0.52, ease: [0.76, 0, 0.24, 1] }}
            className="absolute inset-x-0 bottom-0 h-1/2 bg-[#060001]"
          />

          {/* Center crimson laser seam */}
          <motion.div
            initial={{ scaleX: 0, opacity: 0.3 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 h-[1.5px] w-full max-w-sm origin-center bg-gradient-to-r from-transparent via-red-500 to-transparent shadow-[0_0_24px_rgba(239,68,68,0.9)]"
          />

          <motion.div
            initial={{ opacity: 0, letterSpacing: '0.5em', scale: 0.94 }}
            animate={{ opacity: 1, letterSpacing: '0.36em', scale: 1 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 -mt-9 flex flex-col items-center"
          >
            <span className="font-display text-2xl font-black text-white">
              AX
            </span>
          </motion.div>

          <motion.span
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.14 }}
            className="relative z-10 mt-5 font-mono text-[10px] font-semibold tracking-[0.42em] text-red-400/90 uppercase"
          >
            ARJUNX CORPORATION
          </motion.span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
