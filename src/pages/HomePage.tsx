import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  MessageSquareQuote,
  Scale,
  SearchCheck,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { PRODUCTS, SITE_CONFIG, TESTIMONIALS, type TestimonialItem } from '../data/siteConfig';
import { useStore } from '../context/StoreContext';
import { HeroWordmark } from '../components/effects/HeroWordmark';
import { SpotlightCard } from '../components/effects/SpotlightCard';
import { BrandMarquee } from '../components/effects/BrandMarquee';
import { MagneticButton } from '../components/effects/MagneticButton';
import { SectionProgressRail } from '../components/effects/SectionProgressRail';
import { AnimatedPrice } from '../components/effects/AnimatedPrice';
import { GuaranteeShowcase } from '../components/ui/GuaranteeShowcase';
import { WelcomeBackBar } from '../components/ui/WelcomeBackBar';
import { setPageMeta } from '../utils/seo';

const HOME_CHAPTERS = [
  { id: 'hero', label: 'Hero' },
  { id: 'showcase', label: 'Solutions' },
  { id: 'reviews', label: 'Reviews' },
  { id: 'guarantee', label: 'Guarantee' },
  { id: 'osint', label: 'OSINT' },
  { id: 'why-us', label: 'Why Us' },
];

function ReviewCard({ item }: { item: TestimonialItem }) {
  return (
    <article className="testimonial-marquee-glass rounded-2xl p-5">
      <p className="font-mono text-xs font-semibold tracking-wide text-red-500">{item.tag}</p>
      <p className="mt-2.5 text-sm leading-relaxed text-zinc-200">{item.quote}</p>
      <div className="mt-4 flex items-center gap-3 border-t border-white/[0.07] pt-3.5">
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full p-[1.5px]"
          style={{ background: `linear-gradient(135deg, ${item.ringFrom}, ${item.ringTo})` }}
        >
          <div className="flex h-full w-full items-center justify-center rounded-full bg-[#120608] text-[11px] font-bold text-white">
            {item.avatarInitials}
          </div>
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">{item.username}</p>
          <p className="text-[11px] text-zinc-400">{item.role}</p>
        </div>
        <div className="ml-auto flex items-center gap-0.5 text-amber-400">
          <Star className="h-3 w-3 fill-current" />
          <span className="text-[11px] font-semibold">5.0</span>
        </div>
      </div>
    </article>
  );
}

export function HomePage() {
  const { t, discordInfo, format } = useStore();
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [cursorGlow, setCursorGlow] = useState({ x: 50, y: 40 });
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const mascotParallaxY = useTransform(heroScroll, [0, 1], [0, 56]);
  const glowParallaxY = useTransform(heroScroll, [0, 1], [0, -40]);
  const flagshipProducts = PRODUCTS.filter((p) =>
    ['arjunx-core', 'ax-neural', 'apex-studio'].includes(p.slug)
  );

  useEffect(() => {
    setPageMeta(
      `${SITE_CONFIG.brandFull} — ${SITE_CONFIG.tagline}`,
      'Digital suites, automation tools, authorized vehicle OSINT lookup, and instant license delivery backed by our on-time money-back guarantee.'
    );
    const timer = window.setInterval(() => {
      setPhraseIndex((prev) => (prev + 1) % SITE_CONFIG.heroRotatingPhrases.length);
    }, 2800);
    return () => window.clearInterval(timer);
  }, []);

  const col1 = TESTIMONIALS.slice(0, 4);
  const col2 = TESTIMONIALS.slice(4, 8);
  const col3 = TESTIMONIALS.slice(8, 12);

  const highlights = [
    {
      icon: BarChart3,
      title: 'Engineered For You',
      body: 'Modular digital suites organized cleanly by workflow, scale, and goal — so deploying the right stack takes minutes.',
    },
    {
      icon: ShieldCheck,
      title: 'Secure & Transparent',
      body: 'Clear pricing tiers, encrypted order flows, verified license delivery, and documented policies you can trust.',
    },
    {
      icon: Sparkles,
      title: 'Always Evolving',
      body: 'Frequent feature drops, clean changelogs, active engineering care, and rapid Discord support around the clock.',
    },
  ];

  return (
    <div className="overflow-x-clip">
      <SectionProgressRail chapters={HOME_CHAPTERS} />

      {/* 1. HERO SECTION */}
      <section
        id="hero"
        ref={heroRef}
        className="relative mx-auto flex min-h-screen max-w-6xl items-center px-5 pt-24 pb-24 sm:px-8 sm:pt-28 sm:pb-16 lg:pt-24"
        onPointerMove={(e) => {
          const x = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 14;
          const y = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 10;
          setTilt({ x, y });
          setCursorGlow({
            x: (e.clientX / Math.max(window.innerWidth, 1)) * 100,
            y: (e.clientY / Math.max(window.innerHeight, 1)) * 100,
          });
        }}
      >
        {/* Subtle cursor-following atmospheric crimson sheen */}
        <div
          className="pointer-events-none fixed inset-0 z-0 opacity-45 transition-opacity duration-500"
          style={{
            background: `radial-gradient(520px circle at ${cursorGlow.x}% ${cursorGlow.y}%, rgba(239, 68, 68, 0.14), transparent 55%)`,
          }}
          aria-hidden="true"
        />
        <div className="grid w-full grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,0.98fr)_minmax(0,1.06fr)] lg:gap-8">
          {/* Left hero copy */}
          <div className="relative z-10 flex flex-col items-start">
            <WelcomeBackBar />

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="mb-3 flex items-center gap-3"
            >
              <span className="h-[1.5px] w-8 rounded-full bg-gradient-to-r from-red-500 to-rose-300 shadow-[0_0_12px_rgba(239,68,68,0.85)]" />
              <span className="text-[11px] font-semibold tracking-[0.34em] text-zinc-300 uppercase">
                {SITE_CONFIG.heroEyebrow}
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20, letterSpacing: '0.06em', filter: 'blur(8px)' }}
              animate={{ opacity: 1, y: 0, letterSpacing: '0em', filter: 'blur(0px)' }}
              transition={{ duration: 0.72, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
              className="w-full"
            >
              <HeroWordmark text={SITE_CONFIG.heroWordmark} />
            </motion.h1>

            <motion.div
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.55, delay: 0.14 }}
              className="mt-1 inline-flex flex-col gap-1.5"
            >
              <span className="brand-wordmark-glow font-display text-sm font-bold tracking-[0.44em] uppercase sm:text-[15px]">
                CORPORATION
              </span>
              <span className="corp-laser-line h-[1.5px] w-full rounded-full" aria-hidden="true" />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="mt-5 flex flex-col gap-1.5"
            >
              <span className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                {SITE_CONFIG.heroSubhead}
              </span>
              <span className="relative inline-flex h-[1.45em] items-center gap-2.5 overflow-hidden text-lg font-bold sm:text-xl">
                <span className="phrase-bar-pulse h-4 w-[2.5px] rounded-full bg-red-500 shadow-[0_0_10px_#ef4444]" />
                <AnimatePresence mode="wait">
                  <motion.span
                    key={SITE_CONFIG.heroRotatingPhrases[phraseIndex]}
                    initial={{ y: '85%', opacity: 0, filter: 'blur(6px)' }}
                    animate={{ y: '0%', opacity: 1, filter: 'blur(0px)' }}
                    exit={{ y: '-85%', opacity: 0, filter: 'blur(6px)' }}
                    transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                    className="blaze-text-gradient inline-block whitespace-nowrap"
                  >
                    {SITE_CONFIG.heroRotatingPhrases[phraseIndex]}
                  </motion.span>
                </AnimatePresence>
              </span>
            </motion.div>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.24 }}
              className="shiny-text mt-3 text-base font-medium sm:text-lg"
            >
              {SITE_CONFIG.tagline}
            </motion.p>

            {/* Primary CTA + Secondary link */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.32 }}
              className="mt-8 flex flex-wrap items-center gap-5"
            >
              <MagneticButton>
                <Link
                  to="/products"
                  className="btn-shimmer group inline-flex items-center gap-3 rounded-full bg-white py-2 pr-2 pl-6 text-sm font-bold text-zinc-950 shadow-[0_18px_40px_-14px_rgba(255,255,255,0.45)] transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98]"
                >
                  <span>{t.browseProducts}</span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-950 text-white transition-transform duration-300 group-hover:rotate-45">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </Link>
              </MagneticButton>

              <a
                href="#reviews"
                className="inline-flex items-center gap-2 text-sm font-medium text-zinc-300 underline decoration-white/20 underline-offset-4 transition hover:text-white hover:decoration-red-400"
              >
                <MessageSquareQuote className="h-4 w-4 text-red-400" />
                {t.seeReviews}
              </a>
            </motion.div>
          </div>

          {/* Right floating character artwork */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.72, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex items-center justify-center mix-blend-lighten"
          >
            {/* Ambient crimson radial halo behind warrior */}
            <motion.div
              className="pointer-events-none absolute h-[74%] w-[74%] rounded-full"
              style={{
                y: glowParallaxY,
                background:
                  'radial-gradient(circle, rgba(220,38,38,0.34) 0%, rgba(153,27,27,0.14) 44%, transparent 72%)',
                filter: 'blur(36px)',
              }}
              aria-hidden="true"
            />
            <motion.div
              className="relative w-full max-w-[300px] transition-transform duration-300 ease-out sm:max-w-[420px] lg:max-w-[500px]"
              style={{
                y: mascotParallaxY,
                transform: `translate3d(${tilt.x}px, ${tilt.y}px, 0)`,
              }}
            >
              <img
                src="/hero/blaze-character.jpg"
                alt="ArjunXCorporation futuristic cyber mascot key art"
                loading="eager"
                decoding="async"
                fetchPriority="high"
                onError={(e) => {
                  const img = e.currentTarget;
                  if (img.dataset.retried) return;
                  img.dataset.retried = '1';
                  window.setTimeout(() => {
                    img.src = `/hero/blaze-character.jpg?r=${Date.now()}`;
                  }, 350);
                }}
                className="hero-character-float mx-auto w-full object-contain"
                style={{
                  filter: 'contrast(1.06)',
                  maskImage:
                    'radial-gradient(ellipse 62% 72% at 50% 48%, #000 46%, rgba(0,0,0,0.35) 68%, transparent 88%)',
                  WebkitMaskImage:
                    'radial-gradient(ellipse 62% 72% at 50% 48%, #000 46%, rgba(0,0,0,0.35) 68%, transparent 88%)',
                }}
              />
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Architectural capability bar */}
      <BrandMarquee />

      {/* 1b. FLAGSHIP SOLUTIONS SHOWCASE (Directly on Homepage) */}
      <section id="showcase" className="relative mx-auto max-w-6xl scroll-mt-24 px-5 pt-20 pb-8 sm:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[11px] font-semibold tracking-[0.28em] text-red-400 uppercase">
              Flagship Catalog
            </p>
            <h2 className="font-display mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Built to deploy <span className="blaze-text-gradient">today</span>
            </h2>
          </div>
          <Link
            to="/products"
            className="inline-flex w-fit items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-zinc-200 transition hover:border-red-500/45 hover:bg-red-500/14 hover:text-white"
          >
            View all {PRODUCTS.length} suites
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
          {flagshipProducts.map((product, i) => (
            <motion.div
              key={product.slug}
              initial={{ opacity: 0.92, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.4, delay: i * 0.06 }}
            >
              <Link to={`/products/${product.slug}`} className="group block h-full">
                <SpotlightCard className="flex h-full flex-col overflow-hidden p-0">
                  <div className="relative h-44 overflow-hidden border-b border-white/[0.07] bg-black">
                    <img
                      src={product.image}
                      alt={product.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0204] via-transparent to-transparent"
                      aria-hidden="true"
                    />
                    <span className="absolute top-3 left-3 rounded-full border border-white/15 bg-black/65 px-2.5 py-0.5 font-mono text-[9.5px] font-bold tracking-wider text-zinc-100 uppercase backdrop-blur-md">
                      {product.shortTag}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <h3 className="font-display text-lg font-bold text-white transition group-hover:text-red-300">
                        {product.name}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-400">
                        {product.description}
                      </p>
                    </div>
                    <div className="mt-5 flex items-end justify-between border-t border-white/[0.07] pt-3.5">
                      <div>
                        <p className="font-mono text-[9.5px] tracking-[0.14em] text-zinc-500 uppercase">
                          {t.startsFrom}
                        </p>
                        <p className="font-display text-xl font-extrabold text-white">
                          <AnimatedPrice value={format(product.startsFromInr)} />
                        </p>
                      </div>
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-zinc-200 transition group-hover:border-red-400 group-hover:bg-red-500 group-hover:text-white">
                        <ArrowUpRight className="h-4 w-4" />
                      </span>
                    </div>
                  </div>
                </SpotlightCard>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 2. CUSTOMER REVIEWS MARQUEE */}
      <section id="reviews" className="relative mx-auto max-w-6xl scroll-mt-24 px-5 py-20 sm:px-8">
        {/* Soft breathing crimson aura behind reviews stage */}
        <div
          className="ax-orb-breathe pointer-events-none absolute top-28 left-1/2 h-64 w-[70%] -translate-x-1/2 rounded-full bg-red-600/12 blur-[110px]"
          aria-hidden="true"
        />

        <motion.div
          initial={{ opacity: 0.92, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.45 }}
          className="relative z-10 text-center"
        >
          <div className="inline-flex items-center gap-3.5">
            <span className="ax-eyebrow-line h-px w-12 overflow-hidden bg-red-500/25" aria-hidden="true" />
            <span className="shiny-text font-mono text-[11px] font-semibold tracking-[0.3em] uppercase">
              {t.reviewsBadge}
            </span>
            <span className="ax-eyebrow-line-rev h-px w-12 overflow-hidden bg-red-500/25" aria-hidden="true" />
          </div>
          <h2 className="font-display mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            Trusted by <span className="blaze-text-gradient">builders</span> worldwide
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-zinc-400 sm:text-base">
            Backed by 12,400+ active users — see what creators and teams say about{' '}
            {SITE_CONFIG.brandFull}.
          </p>
        </motion.div>

        <div className="testimonials-viewport testimonials-mask mt-12 grid max-h-[460px] grid-cols-1 gap-4 overflow-hidden md:grid-cols-2 lg:grid-cols-3">
          {/* Column 1 */}
          <div className="testimonials-column-track" style={{ ['--marquee-duration' as string]: '42s' }}>
            {[...col1, ...col1].map((item, idx) => (
              <ReviewCard key={`c1-${idx}-${item.id}`} item={item} />
            ))}
          </div>

          {/* Column 2 */}
          <div
            className="testimonials-column-track reverse hidden md:flex"
            style={{ ['--marquee-duration' as string]: '50s' }}
          >
            {[...col2, ...col2].map((item, idx) => (
              <ReviewCard key={`c2-${idx}-${item.id}`} item={item} />
            ))}
          </div>

          {/* Column 3 */}
          <div
            className="testimonials-column-track hidden lg:flex"
            style={{ ['--marquee-duration' as string]: '46s' }}
          >
            {[...col3, ...col3].map((item, idx) => (
              <ReviewCard key={`c3-${idx}-${item.id}`} item={item} />
            ))}
          </div>
        </div>
      </section>

      {/* 3. BUYER PROTECTION & ON-TIME GUARANTEE */}
      <GuaranteeShowcase />

      {/* 4. OSINT SERVICES SPOTLIGHT */}
      <section id="osint" className="relative mx-auto max-w-6xl scroll-mt-24 px-5 py-12 sm:px-8">
        <motion.div
          initial={{ opacity: 0.92, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.45 }}
        >
          <SpotlightCard className="flex flex-col items-start justify-between gap-6 border-red-500/25 bg-gradient-to-br from-[#190508]/80 via-[#0d0204]/85 to-[#060102]/90 p-7 sm:p-10 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1 text-[11px] font-bold tracking-[0.2em] text-red-300 uppercase">
                <SearchCheck className="h-3.5 w-3.5" />
                OSINT Services
              </span>
              <h2 className="font-display mt-4 text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
                Authorized <span className="blaze-text-gradient">Open-Source</span> Intelligence
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-zinc-400 sm:text-base">
                Lawful public-source research, structured documentation, confidence-graded reporting, and
                strict acceptable-use boundaries for every engagement.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-4 text-xs font-semibold text-zinc-300">
                <Link
                  to="/osint-terms"
                  className="inline-flex items-center gap-1.5 transition hover:text-red-400"
                >
                  <Scale className="h-3.5 w-3.5 text-red-400" />
                  Legal Terms &amp; AUP
                </Link>
                <span className="text-zinc-700">·</span>
                <Link
                  to="/osint-docs"
                  className="inline-flex items-center gap-1.5 transition hover:text-red-400"
                >
                  <BookOpen className="h-3.5 w-3.5 text-red-400" />
                  Documentation
                </Link>
              </div>
            </div>

            <Link
              to="/osint"
              className="btn-crimson btn-shimmer inline-flex shrink-0 items-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-white"
            >
              Explore OSINT Section
              <ArrowRight className="h-4 w-4" />
            </Link>
          </SpotlightCard>
        </motion.div>
      </section>

      {/* 4. WHY CHOOSE US */}
      <section id="why-us" className="relative mx-auto max-w-6xl scroll-mt-24 px-5 py-20 sm:px-8">
        <motion.div
          initial={{ opacity: 0.92, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.45 }}
          className="text-center"
        >
          <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            Why <span className="blaze-text-gradient">{t.whyChooseWord}</span>?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-zinc-400 sm:text-base">
            Craft, Speed, and Reliability — Engineered Inside {SITE_CONFIG.brandFull}.
          </p>
        </motion.div>

        <div className="mt-12 grid grid-cols-1 gap-5 lg:grid-cols-3">
          {highlights.map((card, i) => {
            const Icon = card.icon;
            return (
              <motion.div
                key={card.title}
                initial={{ opacity: 0.92, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{ duration: 0.4, delay: i * 0.05 }}
                className="h-full"
              >
                <SpotlightCard className="flex h-full min-h-[15.5rem] flex-col justify-between p-7">
                  <div>
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-red-500/25 bg-red-500/10 text-red-400 shadow-[0_0_24px_-8px_rgba(239,68,68,0.55)]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3 className="mt-6 text-xl font-bold text-white">{card.title}</h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-zinc-400">{card.body}</p>
                  </div>
                  <div className="mt-6 h-px w-16 bg-gradient-to-r from-red-500/70 to-transparent" />
                </SpotlightCard>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* 5. CLOSING INVITATION */}
      <section className="relative mx-auto max-w-6xl px-5 pt-4 pb-6 sm:px-8">
        <motion.div
          initial={{ opacity: 0.94, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.4 }}
        >
          <SpotlightCard className="relative overflow-hidden border-white/10 bg-gradient-to-b from-[#140306]/90 via-[#0b0204]/92 to-[#070102]/96 px-6 py-14 text-center sm:px-12 sm:py-16">
            <div
              className="pointer-events-none absolute -bottom-32 left-1/2 h-56 w-[58%] -translate-x-1/2 rounded-full bg-red-600/18 blur-[84px]"
              aria-hidden="true"
            />
            <div className="relative z-10 mx-auto max-w-2xl">
              <p className="font-mono text-[11px] font-semibold tracking-[0.26em] text-red-400 uppercase">
                {SITE_CONFIG.brandUpper}
              </p>
              <h2 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
                Ready when{' '}
                <span className="bg-gradient-to-r from-white via-rose-200 to-red-400 bg-clip-text text-transparent">
                  you are
                </span>
                .
              </h2>
              <p className="mx-auto mt-3.5 max-w-lg text-sm leading-relaxed text-zinc-400 sm:text-base">
                Browse the catalog, switch currencies live, or reach our team directly on Discord
                for custom setups and support.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                <MagneticButton>
                  <Link
                    to="/products"
                    className="btn-crimson btn-shimmer inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-bold text-white"
                  >
                    {t.browseProducts}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </MagneticButton>
                <a
                  href={discordInfo?.inviteUrl || SITE_CONFIG.discordInvite}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-white/14 bg-white/[0.04] px-6 py-3 text-sm font-semibold text-zinc-200 transition hover:border-red-500/45 hover:bg-red-500/10 hover:text-white"
                >
                  Join Discord
                  {discordInfo?.memberCount != null && (
                    <span className="rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-zinc-300 tabular-nums">
                      {discordInfo.memberCount}
                    </span>
                  )}
                </a>
              </div>
            </div>
          </SpotlightCard>
        </motion.div>
      </section>
    </div>
  );
}
