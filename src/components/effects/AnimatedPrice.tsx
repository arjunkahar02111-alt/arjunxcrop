import { motion, AnimatePresence } from 'framer-motion';

interface AnimatedPriceProps {
  value: string;
  className?: string;
}

/** Rolling character transition for live currency and plan price updates. */
export function AnimatedPrice({ value, className = '' }: AnimatedPriceProps) {
  return (
    <span className={`inline-flex items-baseline overflow-hidden tabular-nums ${className}`}>
      {value.split('').map((char, idx) => (
        <span key={`${idx}-${char === ' ' ? 'sp' : 'ch'}`} className="relative inline-block overflow-hidden">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={char}
              initial={{ y: '70%', opacity: 0 }}
              animate={{ y: '0%', opacity: 1 }}
              exit={{ y: '-70%', opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="inline-block"
            >
              {char === ' ' ? '\u00A0' : char}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  );
}
