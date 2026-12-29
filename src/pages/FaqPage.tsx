import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Search } from 'lucide-react';
import { FAQ_ITEMS, SITE_CONFIG } from '../data/siteConfig';
import { setPageMeta } from '../utils/seo';
import { cn } from '../utils/format';

export function FaqPage() {
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0].id);
  const [query, setQuery] = useState('');

  useEffect(() => {
    setPageMeta(
      `FAQ — ${SITE_CONFIG.brandFull}`,
      'Answers on delivery windows, money-back guarantee, live currencies, licensing, OSINT tokens, and Discord support.'
    );
  }, []);

  const filtered = FAQ_ITEMS.filter(
    (item) =>
      item.question.toLowerCase().includes(query.toLowerCase()) ||
      item.answer.toLowerCase().includes(query.toLowerCase()) ||
      item.category.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <section className="mx-auto max-w-3xl px-5 pt-32 pb-20 sm:px-8 sm:pt-36">
      <div className="text-center">
        <span className="inline-flex items-center rounded-full border border-red-500/25 bg-red-500/10 px-3.5 py-1 text-[11px] font-bold tracking-[0.2em] text-red-300 uppercase">
          Help center
        </span>
        <h1 className="font-display mt-5 text-3xl font-extrabold tracking-tight text-white uppercase sm:text-5xl">
          Frequently Asked <span className="blaze-text-gradient">Questions</span>
        </h1>
        <p className="mt-3 text-sm text-zinc-400">
          Quick answers on delivery, currencies, licensing, updates, and Discord support.
        </p>

        {/* Search input */}
        <div className="relative mx-auto mt-7 max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search questions..."
            className="w-full rounded-full border border-white/10 bg-white/[0.04] py-2.5 pr-4 pl-10 text-sm text-white placeholder-zinc-500 backdrop-blur-xl transition outline-none focus:border-red-500/55 focus:bg-white/[0.07]"
          />
        </div>
      </div>

      <div className="mt-10 space-y-3">
        {filtered.map((item) => {
          const isOpen = openId === item.id;
          return (
            <div
              key={item.id}
              className={cn(
                'overflow-hidden rounded-2xl border backdrop-blur-xl transition-colors duration-200',
                isOpen
                  ? 'border-red-500/40 bg-red-500/[0.06]'
                  : 'border-white/[0.08] bg-white/[0.03] hover:border-white/16'
              )}
            >
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? null : item.id)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                aria-expanded={isOpen}
              >
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] font-bold tracking-[0.18em] text-red-400 uppercase">
                    {item.category}
                  </span>
                  <span className="text-sm font-semibold text-white sm:text-[15px]">
                    {item.question}
                  </span>
                </div>
                <ChevronDown
                  className={cn(
                    'h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-300',
                    isOpen && 'rotate-180 text-red-400'
                  )}
                />
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden"
                  >
                    <p className="border-t border-white/[0.06] px-5 pt-3.5 pb-4 text-sm leading-relaxed text-zinc-300">
                      {item.answer}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <p className="py-10 text-center text-sm text-zinc-500">
            No matching questions found for "{query}".
          </p>
        )}
      </div>
    </section>
  );
}
