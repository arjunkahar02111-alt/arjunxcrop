import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export interface ToastInput {
  title: string;
  description?: string;
  variant?: 'success' | 'info' | 'error';
  durationMs?: number;
}

interface ToastRecord extends ToastInput {
  id: number;
  variant: 'success' | 'info' | 'error';
  durationMs: number;
}

interface ToastContextValue {
  showToast: (toast: ToastInput) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

let toastSeq = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastRecord[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ title, description, variant = 'success', durationMs = 3800 }: ToastInput) => {
      const id = toastSeq++;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, variant, durationMs }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, durationMs);
    },
    []
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        className="pointer-events-none fixed top-20 right-4 z-[600] flex w-[min(92vw,340px)] flex-col gap-2.5 sm:right-6"
        aria-live="polite"
      >
        <AnimatePresence mode="popLayout">
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              layout
              drag="x"
              dragConstraints={{ left: 0, right: 160 }}
              dragElastic={{ left: 0.08, right: 0.5 }}
              onDragEnd={(_, info) => {
                if (info.offset.x > 75 || info.velocity.x > 400) dismiss(toast.id);
              }}
              initial={{ opacity: 0, x: 48, scale: 0.94 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 80, scale: 0.92 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              style={{ ['--toast-duration' as string]: `${toast.durationMs}ms` }}
              className="swipe-toast__card pointer-events-auto cursor-grab rounded-2xl text-zinc-100 active:cursor-grabbing"
            >
              <div className="flex items-start gap-3 px-4 py-3">
                <span className="mt-0.5 shrink-0">
                  {toast.variant === 'error' ? (
                    <AlertCircle className="h-4 w-4 text-red-400" />
                  ) : toast.variant === 'info' ? (
                    <Info className="h-4 w-4 text-amber-400" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-white">{toast.title}</p>
                  {toast.description && (
                    <p className="mt-0.5 text-xs text-zinc-300">{toast.description}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(toast.id)}
                  className="rounded-lg p-1 text-zinc-400 transition hover:bg-white/10 hover:text-white"
                  aria-label="Dismiss notification"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="swipe-toast__fuse" />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
