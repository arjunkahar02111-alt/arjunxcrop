import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUpRight, History } from 'lucide-react';
import { PRODUCTS, SITE_CONFIG, type ProductItem } from '../data/siteConfig';
import { useStore } from '../context/StoreContext';
import { KineticHeading } from '../components/effects/KineticHeading';
import { AnimatedPrice } from '../components/effects/AnimatedPrice';
import { TiltCard } from '../components/effects/TiltCard';
import { BrandMark } from '../components/ui/BrandMark';
import { readVisitRecord } from '../utils/visitTracker';
import { setPageMeta } from '../utils/seo';
import { cn } from '../utils/format';

const CATEGORIES: Array<'All' | ProductItem['category']> = ['All', 'Flagship', 'Automation', 'Utility'];

export function ProductsPage() {
  const navigate = useNavigate();
  const { format, t } = useStore();
  const [category, setCategory] = useState<'All' | ProductItem['category']>('All');
  const [recentProducts, setRecentProducts] = useState<ProductItem[]>([]);

  useEffect(() => {
    setPageMeta(
      `${t.featuredPanels} — ${SITE_CONFIG.brandFull}`,
      `Explore ${SITE_CONFIG.brandFull} digital suites, automation engines, and UI/UX toolkits with live currency pricing.`
    );
    const record = readVisitRecord();
    if (record?.recentSlugs?.length) {
      const matched = record.recentSlugs
        .map((s) => PRODUCTS.find((p) => p.slug === s))
        .filter((p): p is ProductItem => Boolean(p));
      setRecentProducts(matched);
    }
  }, [t.featuredPanels]);

  const filtered =
    category === 'All' ? PRODUCTS : PRODUCTS.filter((product) => product.category === category);

  return (
    <section className="mx-auto max-w-6xl px-5 pt-32 pb-16 sm:px-8 sm:pt-36">
      <div className="text-center">
        <KineticHeading
          text={t.featuredPanels}
          className="text-4xl font-bold tracking-tight sm:text-6xl"
        />
        <p className="mx-auto mt-3 max-w-lg text-sm text-zinc-400 sm:text-base">
          Explore {SITE_CONFIG.brandFull} digital suites, automation engines, and UI/UX toolkits with live currency pricing.
        </p>

        {/* Subtle category filter pills */}
        <div className="mt-8 inline-flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-white/[0.08] bg-black/40 p-1.5 backdrop-blur-xl">
          {CATEGORIES.map((cat) => {
            const active = cat === category;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={cn(
                  'relative rounded-full px-4 py-1.5 text-xs font-semibold transition-colors',
                  active ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
                )}
              >
                {active && (
                  <motion.span
                    layoutId="catalog-filter-pill"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-full bg-red-500/85 shadow-[0_0_16px_rgba(239,68,68,0.5)]"
                  />
                )}
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Recently viewed quick-resume strip for returning visitors */}
      {recentProducts.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="mt-9 rounded-2xl border border-white/[0.08] bg-white/[0.025] px-4 py-3 backdrop-blur-xl sm:px-5"
        >
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.18em] text-zinc-400 uppercase">
              <History className="h-3.5 w-3.5 text-red-400" />
              Recently Viewed
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {recentProducts.map((item) => (
                <button
                  key={item.slug}
                  type="button"
                  onClick={() => navigate(`/products/${item.slug}`)}
                  className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/45 py-1 pr-3 pl-1 text-xs font-medium text-zinc-200 transition hover:border-red-500/45 hover:text-white"
                >
                  <img
                    src={item.image}
                    alt=""
                    className="h-5 w-5 rounded-full object-cover"
                  />
                  <span>{item.name}</span>
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      )}

      {/* 3-column product card grid */}
      <motion.div layout className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {filtered.map((product, index) => (
            <motion.div
              layout
              key={product.slug}
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.12 } }}
              transition={{ duration: 0.22, delay: index * 0.02, ease: [0.22, 1, 0.36, 1] }}
            >
              <TiltCard
                role="link"
                tabIndex={0}
                onClick={() => navigate(`/products/${product.slug}`)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigate(`/products/${product.slug}`);
                  }
                }}
                className="group h-full cursor-pointer overflow-hidden rounded-2xl border border-white/[0.08] bg-[#120507]/75 shadow-[0_20px_50px_-24px_rgba(0,0,0,0.88)] backdrop-blur-xl transition-colors duration-300 hover:border-red-500/50 hover:shadow-[0_26px_64px_-20px_rgba(220,38,38,0.44)] focus:ring-2 focus:ring-red-500/60 focus:outline-none"
              >
                {/* 16:9 art banner */}
                <div className="relative aspect-video w-full overflow-hidden bg-black">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
                  />
                  {/* Top-right category tag */}
                  <span className="absolute top-3 right-3 rounded-full border border-white/15 bg-black/55 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-zinc-200 uppercase backdrop-blur-md">
                    {product.shortTag}
                  </span>
                  {/* Bottom fade + card title */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-[#120507] via-[#120507]/60 to-transparent" />
                  <div className="absolute inset-x-4 bottom-3 flex items-end justify-between">
                    <h2 className="text-xl font-bold tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
                      {product.name}
                    </h2>
                    <span className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-black/50 text-white opacity-0 transition-all duration-200 group-hover:opacity-100">
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>

                {/* Footer bar */}
                <div className="flex items-center justify-between border-t border-white/[0.06] px-4 py-3.5">
                  <div>
                    <p className="text-[10px] font-semibold tracking-[0.18em] text-zinc-500 uppercase">
                      {t.startsFrom}
                    </p>
                    <p className="mt-0.5 text-lg font-extrabold text-white">
                      <AnimatedPrice value={format(product.startsFromInr)} />
                    </p>
                  </div>
                  <BrandMark size="sm" showText={false} />
                </div>
              </TiltCard>
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
    </section>
  );
}
