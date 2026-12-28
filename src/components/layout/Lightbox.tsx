import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export function Lightbox() {
  const { lightboxImage, setLightboxImage } = useStore();

  useEffect(() => {
    if (!lightboxImage) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxImage(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxImage, setLightboxImage]);

  return (
    <AnimatePresence>
      {lightboxImage && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-[700] flex items-center justify-center bg-black/92 p-4 backdrop-blur-xl sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={lightboxImage.alt}
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            className="fixed top-5 right-5 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition hover:bg-red-500/40"
            aria-label="Close preview"
          >
            <X className="h-5 w-5" />
          </button>

          <motion.img
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.92, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            src={lightboxImage.src}
            alt={lightboxImage.alt}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[86vh] w-auto max-w-[92vw] rounded-2xl border border-white/10 object-contain shadow-[0_32px_100px_rgba(0,0,0,0.9)]"
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
