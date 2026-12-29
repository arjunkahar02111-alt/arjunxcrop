export type CurrencyCode =
  | 'INR'
  | 'USD'
  | 'EUR'
  | 'GBP'
  | 'CAD'
  | 'AUD'
  | 'PKR'
  | 'BDT'
  | 'AED'
  | 'RUB';

export type LanguageCode =
  | 'en'
  | 'hi'
  | 'ur'
  | 'bn'
  | 'ar'
  | 'es'
  | 'pt'
  | 'fr'
  | 'ru'
  | 'de';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  label: string;
  /** Multiplier relative to INR base price */
  rateFromInr: number;
  decimals: number;
}

export interface LanguageConfig {
  code: LanguageCode;
  label: string;
  nativeLabel: string;
  rtl?: boolean;
  flag: {
    type: 'tricolor-h' | 'tricolor-v' | 'bicolor-h' | 'union' | 'circle' | 'stripe-ar';
    colors: string[];
  };
}

export interface ProductPlan {
  id: string;
  label: string;
  durationDays: number | null;
  priceInr: number;
  badge?: string;
}

export interface ProductReview {
  id: string;
  author: string;
  handle: string;
  rating: number;
  comment: string;
  date: string;
  plan: string;
  accentFrom: string;
  accentTo: string;
}

export interface ProductItem {
  slug: string;
  name: string;
  shortTag: string;
  category: 'Flagship' | 'Automation' | 'Utility';
  image: string;
  description: string;
  highlights: string[];
  rating: number;
  reviewsCount: number;
  soldCount: number;
  startsFromInr: number;
  plans: ProductPlan[];
  accentColor: string;
  ratingBreakdown: { stars: number; count: number }[];
  reviews: ProductReview[];
}

export interface TestimonialItem {
  id: string;
  tag: string;
  quote: string;
  username: string;
  role: string;
  avatarInitials: string;
  ringFrom: string;
  ringTo: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: string;
}

export interface LegalSection {
  number: string;
  title: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface LegalDocument {
  slug: string;
  badge: string;
  title: string;
  subtitle: string;
  updatedAt: string;
  sections: LegalSection[];
}

export const SITE_CONFIG = {
  brandFirst: 'ArjunX',
  brandAccent: 'Corporation',
  brandFull: 'ArjunXCorporation',
  brandUpper: 'ARJUNX CORPORATION',
  tagline: 'Where Precision Meets Ambition',
  heroEyebrow: 'EST. 2024',
  heroWordmark: 'ARJUNX',
  heroSubhead: 'Digital Suites & Custom Software',
  heroRotatingPhrases: ['Built To Scale', 'Shipped Fast', 'Zero Compromise', '24/7 Support'],
  year: 2026,
  establishedYear: 2024,
  discordInvite: 'https://discord.gg/8JU9tYx7mN',
  discordSupport: 'https://discord.gg/8JU9tYx7mN',
  portfolioUrl: 'https://www.arjunkaharofficial.in/',
  email: 'kahararjun537@gmail.com',
  handles: {
    support: 'Live Discord Helpdesk',
    discord: 'discord.gg/8JU9tYx7mN',
    email: 'kahararjun537@gmail.com',
    portfolio: 'arjunkaharofficial.in',
  },
};

export const CURRENCIES: CurrencyConfig[] = [
  { code: 'INR', symbol: '₹', label: 'Indian Rupee', rateFromInr: 1, decimals: 0 },
  { code: 'USD', symbol: '$', label: 'US Dollar', rateFromInr: 0.012, decimals: 2 },
  { code: 'EUR', symbol: '€', label: 'Euro', rateFromInr: 0.011, decimals: 2 },
  { code: 'GBP', symbol: '£', label: 'British Pound', rateFromInr: 0.0095, decimals: 2 },
  { code: 'CAD', symbol: 'C$', label: 'Canadian Dollar', rateFromInr: 0.0165, decimals: 2 },
  { code: 'AUD', symbol: 'A$', label: 'Australian Dollar', rateFromInr: 0.0185, decimals: 2 },
  { code: 'PKR', symbol: 'Rs ', label: 'Pakistani Rupee', rateFromInr: 3.34, decimals: 0 },
  { code: 'BDT', symbol: '৳', label: 'Bangladeshi Taka', rateFromInr: 1.44, decimals: 0 },
  { code: 'AED', symbol: 'AED ', label: 'UAE Dirham', rateFromInr: 0.044, decimals: 2 },
  { code: 'RUB', symbol: '₽', label: 'Russian Ruble', rateFromInr: 1.16, decimals: 0 },
];

export const LANGUAGES: LanguageConfig[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', flag: { type: 'union', colors: ['#012169', '#C8102E', '#FFFFFF'] } },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', flag: { type: 'tricolor-h', colors: ['#FF9933', '#FFFFFF', '#138808'] } },
  { code: 'ur', label: 'Urdu', nativeLabel: 'اردو', rtl: true, flag: { type: 'stripe-ar', colors: ['#FFFFFF', '#01411C'] } },
  { code: 'bn', label: 'Bengali', nativeLabel: 'বাংলা', flag: { type: 'circle', colors: ['#006A4E', '#F42A41'] } },
  { code: 'ar', label: 'Arabic', nativeLabel: 'العربية', rtl: true, flag: { type: 'tricolor-h', colors: ['#006C35', '#FFFFFF', '#006C35'] } },
  { code: 'es', label: 'Spanish', nativeLabel: 'Español', flag: { type: 'tricolor-h', colors: ['#AA151B', '#F1BF00', '#AA151B'] } },
  { code: 'pt', label: 'Portuguese', nativeLabel: 'Português', flag: { type: 'circle', colors: ['#009C3B', '#FFDF00'] } },
  { code: 'fr', label: 'French', nativeLabel: 'Français', flag: { type: 'tricolor-v', colors: ['#0055A4', '#FFFFFF', '#EF4135'] } },
  { code: 'ru', label: 'Russian', nativeLabel: 'Русский', flag: { type: 'tricolor-h', colors: ['#FFFFFF', '#0039A6', '#D52B1E'] } },
  { code: 'de', label: 'German', nativeLabel: 'Deutsch', flag: { type: 'tricolor-h', colors: ['#000000', '#DD0000', '#FFCE00'] } },
];

export const UI_TRANSLATIONS: Record<
  LanguageCode,
  {
    navHome: string;
    navProducts: string;
    navAbout: string;
    navFaq: string;
    navContact: string;
    browseProducts: string;
    seeReviews: string;
    featuredPanels: string;
    startsFrom: string;
    addToCart: string;
    payNow: string;
    reviewsBadge: string;
    whyChooseTitle: string;
    whyChooseWord: string;
    done: string;
    settings: string;
    currency: string;
    language: string;
  }
> = {
  en: {
    navHome: 'Home',
    navProducts: 'Solutions',
    navAbout: 'About',
    navFaq: 'FAQ',
    navContact: 'Contact',
    browseProducts: 'Explore Products',
    seeReviews: 'See client reviews',
    featuredPanels: 'Flagship Solutions',
    startsFrom: 'STARTS FROM',
    addToCart: 'Add To Cart',
    payNow: 'Order Now',
    reviewsBadge: 'CLIENT REVIEWS',
    whyChooseTitle: 'Why ArjunX?',
    whyChooseWord: 'ArjunX',
    done: 'Done',
    settings: 'Preferences',
    currency: 'Currency',
    language: 'Language',
  },
  hi: {
    navHome: 'होम',
    navProducts: 'सॉल्यूशंस',
    navAbout: 'हमारे बारे में',
    navFaq: 'सवाल',
    navContact: 'संपर्क',
    browseProducts: 'प्रोडक्ट्स देखें',
    seeReviews: 'क्लाइंट समीक्षाएं देखें',
    featuredPanels: 'प्रमुख सॉल्यूशंस',
    startsFrom: 'शुरुआत',
    addToCart: 'कार्ट में जोड़ें',
    payNow: 'ऑर्डर करें',
    reviewsBadge: 'क्लाइंट समीक्षाएं',
    whyChooseTitle: 'क्यों ArjunX?',
    whyChooseWord: 'ArjunX',
    done: 'हो गया',
    settings: 'सेटिंग्स',
    currency: 'मुद्रा',
    language: 'भाषा',
  },
  ur: {
    navHome: 'ہوم',
    navProducts: 'سلوشنز',
    navAbout: 'ہمارے بارے میں',
    navFaq: 'سوالات',
    navContact: 'رابطہ',
    browseProducts: 'پروڈکٹس دیکھیں',
    seeReviews: 'کلائنٹ آراء',
    featuredPanels: 'نمایاں سلوشنز',
    startsFrom: 'شروع قیمت',
    addToCart: 'کارٹ میں شامل کریں',
    payNow: 'آرڈر کریں',
    reviewsBadge: 'کلائنٹ جائزے',
    whyChooseTitle: 'کیوں ArjunX؟',
    whyChooseWord: 'ArjunX',
    done: 'مکمل',
    settings: 'ترجیحات',
    currency: 'کرنسی',
    language: 'زبان',
  },
  bn: {
    navHome: 'হোম',
    navProducts: 'সলিউশন',
    navAbout: 'সম্পর্কে',
    navFaq: 'প্রশ্ন',
    navContact: 'যোগাযোগ',
    browseProducts: 'প্রোডাক্ট দেখুন',
    seeReviews: 'ক্লায়েন্ট রিভিউ',
    featuredPanels: 'প্রধান সলিউশন',
    startsFrom: 'শুরু',
    addToCart: 'কার্টে যোগ করুন',
    payNow: 'অর্ডার করুন',
    reviewsBadge: 'ক্লায়েন্ট মতামত',
    whyChooseTitle: 'কেন ArjunX?',
    whyChooseWord: 'ArjunX',
    done: 'সম্পন্ন',
    settings: 'পছন্দসমূহ',
    currency: 'মুদ্রা',
    language: 'ভাষা',
  },
  ar: {
    navHome: 'الرئيسية',
    navProducts: 'الحلول',
    navAbout: 'من نحن',
    navFaq: 'الأسئلة',
    navContact: 'تواصل',
    browseProducts: 'استكشف المنتجات',
    seeReviews: 'آراء العملاء',
    featuredPanels: 'الحلول الرئيسية',
    startsFrom: 'يبدأ من',
    addToCart: 'أضف للسلة',
    payNow: 'اطلب الآن',
    reviewsBadge: 'تقييمات العملاء',
    whyChooseTitle: 'لماذا ArjunX؟',
    whyChooseWord: 'ArjunX',
    done: 'تم',
    settings: 'التفضيلات',
    currency: 'العملة',
    language: 'اللغة',
  },
  es: {
    navHome: 'Inicio',
    navProducts: 'Soluciones',
    navAbout: 'Nosotros',
    navFaq: 'FAQ',
    navContact: 'Contacto',
    browseProducts: 'Explorar Productos',
    seeReviews: 'Ver reseñas',
    featuredPanels: 'Soluciones Destacadas',
    startsFrom: 'DESDE',
    addToCart: 'Añadir al Carrito',
    payNow: 'Pedir Ahora',
    reviewsBadge: 'OPINIONES DE CLIENTES',
    whyChooseTitle: '¿Por qué ArjunX?',
    whyChooseWord: 'ArjunX',
    done: 'Listo',
    settings: 'Preferencias',
    currency: 'Moneda',
    language: 'Idioma',
  },
  pt: {
    navHome: 'Início',
    navProducts: 'Soluções',
    navAbout: 'Sobre',
    navFaq: 'FAQ',
    navContact: 'Contato',
    browseProducts: 'Explorar Produtos',
    seeReviews: 'Ver avaliações',
    featuredPanels: 'Soluções Principais',
    startsFrom: 'A PARTIR DE',
    addToCart: 'Adicionar ao Carrinho',
    payNow: 'Pedir Agora',
    reviewsBadge: 'AVALIAÇÕES',
    whyChooseTitle: 'Por que ArjunX?',
    whyChooseWord: 'ArjunX',
    done: 'Concluído',
    settings: 'Preferências',
    currency: 'Moeda',
    language: 'Idioma',
  },
  fr: {
    navHome: 'Accueil',
    navProducts: 'Solutions',
    navAbout: 'À propos',
    navFaq: 'FAQ',
    navContact: 'Contact',
    browseProducts: 'Explorer',
    seeReviews: 'Voir les avis',
    featuredPanels: 'Solutions Phares',
    startsFrom: 'À PARTIR DE',
    addToCart: 'Ajouter au Panier',
    payNow: 'Commander',
    reviewsBadge: 'AVIS CLIENTS',
    whyChooseTitle: 'Pourquoi ArjunX ?',
    whyChooseWord: 'ArjunX',
    done: 'Terminé',
    settings: 'Préférences',
    currency: 'Devise',
    language: 'Langue',
  },
  ru: {
    navHome: 'Главная',
    navProducts: 'Решения',
    navAbout: 'О нас',
    navFaq: 'FAQ',
    navContact: 'Контакты',
    browseProducts: 'Каталог',
    seeReviews: 'Отзывы клиентов',
    featuredPanels: 'Флагманские решения',
    startsFrom: 'ОТ',
    addToCart: 'В корзину',
    payNow: 'Заказать',
    reviewsBadge: 'ОТЗЫВЫ КЛИЕНТОВ',
    whyChooseTitle: 'Почему ArjunX?',
    whyChooseWord: 'ArjunX',
    done: 'Готово',
    settings: 'Настройки',
    currency: 'Валюта',
    language: 'Язык',
  },
  de: {
    navHome: 'Start',
    navProducts: 'Lösungen',
    navAbout: 'Über uns',
    navFaq: 'FAQ',
    navContact: 'Kontakt',
    browseProducts: 'Produkte entdecken',
    seeReviews: 'Bewertungen ansehen',
    featuredPanels: 'Flaggschiff-Lösungen',
    startsFrom: 'AB',
    addToCart: 'In den Warenkorb',
    payNow: 'Jetzt bestellen',
    reviewsBadge: 'KUNDENBEWERTUNGEN',
    whyChooseTitle: 'Warum ArjunX?',
    whyChooseWord: 'ArjunX',
    done: 'Fertig',
    settings: 'Einstellungen',
    currency: 'Währung',
    language: 'Sprache',
  },
};

export const PRODUCTS: ProductItem[] = [
  {
    slug: 'arjunx-core',
    name: 'ArjunX Core',
    shortTag: 'Flagship Suite',
    category: 'Flagship',
    image: '/products/elite.jpg',
    description:
      'Our flagship command platform engineered for founders, studios, and power teams — uniting dark-mode dashboards, modular workspace presets, and priority ArjunX engineering support.',
    highlights: [
      'Instant digital workspace provisioning right after order confirmation',
      'Ultra-clean glass UI system tuned for speed and zero visual clutter',
      'Cloud-synced configuration profiles with one-click backup and rollback',
      'Direct priority Discord channel with ArjunXCorporation engineers',
    ],
    rating: 5.0,
    reviewsCount: 64,
    soldCount: 312,
    startsFromInr: 499,
    accentColor: '#f59e0b',
    plans: [
      { id: '7d', label: '7 Days', durationDays: 7, priceInr: 499 },
      { id: '14d', label: '14 Days', durationDays: 14, priceInr: 899 },
      { id: '30d', label: '30 Days', durationDays: 30, priceInr: 1499, badge: 'BEST' },
      { id: 'life', label: 'Lifetime', durationDays: null, priceInr: 4499 },
    ],
    ratingBreakdown: [
      { stars: 5, count: 61 },
      { stars: 4, count: 3 },
      { stars: 3, count: 0 },
      { stars: 2, count: 0 },
      { stars: 1, count: 0 },
    ],
    reviews: [
      {
        id: 'er1',
        author: 'Aarav K.',
        handle: '@aarav_builds',
        rating: 5,
        comment: 'Set up in two minutes flat. The UI craft feels like an enterprise flagship.',
        date: '2 days ago',
        plan: '30 Days',
        accentFrom: '#ef4444',
        accentTo: '#f59e0b',
      },
      {
        id: 'er2',
        author: 'Zayn R.',
        handle: '@zaynr_dev',
        rating: 5,
        comment: 'Regular releases, crisp docs, and the team actually listens to feedback.',
        date: '1 week ago',
        plan: 'Lifetime',
        accentFrom: '#ef4444',
        accentTo: '#6366f1',
      },
      {
        id: 'er3',
        author: 'Rohan M.',
        handle: '@rohanx',
        rating: 5,
        comment: 'Easily the highest value suite in our stack. Zero friction from day one.',
        date: '2 weeks ago',
        plan: '14 Days',
        accentFrom: '#dc2626',
        accentTo: '#a855f7',
      },
    ],
  },
  {
    slug: 'ax-neural',
    name: 'AX Neural',
    shortTag: 'AI Automation',
    category: 'Automation',
    image: '/products/internal.jpg',
    description:
      'Intelligent workflow automation engine built for rapid prototyping, custom bot orchestration, scheduled pipelines, and clean analytics visibility across every task.',
    highlights: [
      'Keyboard-first command palette with reusable automation templates',
      'Smart webhook triggers and instant execution telemetry dashboards',
      'Versioned changelog feed embedded directly inside the member hub',
      'Flexible API key controls with role-based access boundaries',
    ],
    rating: 4.9,
    reviewsCount: 48,
    soldCount: 214,
    startsFromInr: 699,
    accentColor: '#a855f7',
    plans: [
      { id: '7d', label: '7 Days', durationDays: 7, priceInr: 699 },
      { id: '14d', label: '14 Days', durationDays: 14, priceInr: 1299 },
      { id: '30d', label: '30 Days', durationDays: 30, priceInr: 2199, badge: 'BEST' },
      { id: 'life', label: 'Lifetime', durationDays: null, priceInr: 5999 },
    ],
    ratingBreakdown: [
      { stars: 5, count: 44 },
      { stars: 4, count: 4 },
      { stars: 3, count: 0 },
      { stars: 2, count: 0 },
      { stars: 1, count: 0 },
    ],
    reviews: [
      {
        id: 'ir1',
        author: 'Karan S.',
        handle: '@karans_ops',
        rating: 5,
        comment: 'Saved our team hours every week. Blazing fast and super minimal.',
        date: '4 days ago',
        plan: '30 Days',
        accentFrom: '#a855f7',
        accentTo: '#ef4444',
      },
      {
        id: 'ir2',
        author: 'Dev P.',
        handle: '@devplayz',
        rating: 5,
        comment: 'Clear pipeline visibility and rapid Discord help whenever we tweak rules.',
        date: '10 days ago',
        plan: '7 Days',
        accentFrom: '#6366f1',
        accentTo: '#ef4444',
      },
    ],
  },
  {
    slug: 'pulse-engine',
    name: 'Pulse Engine',
    shortTag: 'Performance',
    category: 'Flagship',
    image: '/products/silent-aim.jpg',
    description:
      'High-speed performance profiling and runtime tuning suite designed to eliminate bottlenecks, track frame pacing, and keep complex web and desktop builds buttery smooth.',
    highlights: [
      'Real-time crimson telemetry overlays inspired by broadcast graphics',
      'One-click preset switching between development and benchmark profiles',
      'Automated build regression checks before each production push',
      'Full library of tuning guides and live community benchmarks',
    ],
    rating: 4.9,
    reviewsCount: 41,
    soldCount: 189,
    startsFromInr: 399,
    accentColor: '#ef4444',
    plans: [
      { id: '7d', label: '7 Days', durationDays: 7, priceInr: 399 },
      { id: '14d', label: '14 Days', durationDays: 14, priceInr: 749 },
      { id: '30d', label: '30 Days', durationDays: 30, priceInr: 1299, badge: 'BEST' },
      { id: 'life', label: 'Lifetime', durationDays: null, priceInr: 3799 },
    ],
    ratingBreakdown: [
      { stars: 5, count: 37 },
      { stars: 4, count: 3 },
      { stars: 3, count: 1 },
      { stars: 2, count: 0 },
      { stars: 1, count: 0 },
    ],
    reviews: [
      {
        id: 'sr1',
        author: 'Vikram D.',
        handle: '@vikramd_dev',
        rating: 5,
        comment: 'Spotted a shader bottleneck in five minutes. Worth every rupee.',
        date: '5 days ago',
        plan: '30 Days',
        accentFrom: '#ef4444',
        accentTo: '#991b1b',
      },
    ],
  },
  {
    slug: 'shieldx-vault',
    name: 'ShieldX Vault',
    shortTag: 'Security Kit',
    category: 'Utility',
    image: '/products/cover-silent-aim.svg',
    description:
      'Hardened license management, API guardrails, and zero-trust environment configuration toolkit crafted to protect modern SaaS apps and digital storefronts.',
    highlights: [
      'Modular access policies with clean audit trail formatting',
      'Automated health checks and expiration alerts inside your hub',
      'Multi-region CDN mirror configs for resilient global uptime',
      'Transparent security checklists maintained by ArjunX engineering',
    ],
    rating: 4.8,
    reviewsCount: 34,
    soldCount: 142,
    startsFromInr: 599,
    accentColor: '#f97316',
    plans: [
      { id: '7d', label: '7 Days', durationDays: 7, priceInr: 599 },
      { id: '14d', label: '14 Days', durationDays: 14, priceInr: 1099 },
      { id: '30d', label: '30 Days', durationDays: 30, priceInr: 1799, badge: 'BEST' },
      { id: 'life', label: 'Lifetime', durationDays: null, priceInr: 4999 },
    ],
    ratingBreakdown: [
      { stars: 5, count: 29 },
      { stars: 4, count: 4 },
      { stars: 3, count: 1 },
      { stars: 2, count: 0 },
      { stars: 1, count: 0 },
    ],
    reviews: [
      {
        id: 'cr1',
        author: 'Samir H.',
        handle: '@samir_sec',
        rating: 5,
        comment: 'Polished defaults and super responsive engineering support.',
        date: '1 week ago',
        plan: '30 Days',
        accentFrom: '#f97316',
        accentTo: '#dc2626',
      },
    ],
  },
  {
    slug: 'bridgex-sync',
    name: 'BridgeX Sync',
    shortTag: 'Cloud Utility',
    category: 'Utility',
    image: '/products/uid-bypass.svg',
    description:
      'Lightweight cross-device sync utility for teams managing webhooks, environment snapshots, and real-time deployment notifications without heavy SaaS bloat.',
    highlights: [
      'Minimal footprint companion CLI & web dashboard combo',
      'Step-by-step onboarding guides with clean visual diagrams',
      'Live status badge showing real-time edge node health',
      'Instant Discord ticket handoff for urgent deployment issues',
    ],
    rating: 4.9,
    reviewsCount: 37,
    soldCount: 168,
    startsFromInr: 349,
    accentColor: '#06b6d4',
    plans: [
      { id: '7d', label: '7 Days', durationDays: 7, priceInr: 349 },
      { id: '14d', label: '14 Days', durationDays: 14, priceInr: 649 },
      { id: '30d', label: '30 Days', durationDays: 30, priceInr: 1099, badge: 'BEST' },
      { id: 'life', label: 'Lifetime', durationDays: null, priceInr: 2999 },
    ],
    ratingBreakdown: [
      { stars: 5, count: 34 },
      { stars: 4, count: 3 },
      { stars: 3, count: 0 },
      { stars: 2, count: 0 },
      { stars: 1, count: 0 },
    ],
    reviews: [
      {
        id: 'ur1',
        author: 'Kabir N.',
        handle: '@kabir_cloud',
        rating: 5,
        comment: 'Feather-light utility with crystal clear setup documentation.',
        date: '3 days ago',
        plan: '14 Days',
        accentFrom: '#06b6d4',
        accentTo: '#ef4444',
      },
    ],
  },
  {
    slug: 'apex-studio',
    name: 'Apex Studio',
    shortTag: 'UI/UX Pack',
    category: 'Automation',
    image: '/products/aimkill.svg',
    description:
      'Signature ArjunXCorporation creative pack featuring custom WebGL shaders, obsidian-crimson glassmorphism components, Lenis motion rigs, and production-ready React templates.',
    highlights: [
      'Complete WebGL LightRays, EmberParticles, and WarpText source modules',
      'Responsive desktop pill navbar and mobile navigation dock systems',
      'Multi-currency and multi-language RTL modal infrastructure included',
      'Priority customization support on 30-Day and Lifetime studio tiers',
    ],
    rating: 5.0,
    reviewsCount: 52,
    soldCount: 238,
    startsFromInr: 799,
    accentColor: '#dc2626',
    plans: [
      { id: '7d', label: '7 Days', durationDays: 7, priceInr: 799 },
      { id: '14d', label: '14 Days', durationDays: 14, priceInr: 1499 },
      { id: '30d', label: '30 Days', durationDays: 30, priceInr: 2499, badge: 'BEST' },
      { id: 'life', label: 'Lifetime', durationDays: null, priceInr: 6499 },
    ],
    ratingBreakdown: [
      { stars: 5, count: 49 },
      { stars: 4, count: 3 },
      { stars: 3, count: 0 },
      { stars: 2, count: 0 },
      { stars: 1, count: 0 },
    ],
    reviews: [
      {
        id: 'ar1',
        author: 'Nikhil T.',
        handle: '@nikhil_ui',
        rating: 5,
        comment: 'Turned our landing page into a showstopper overnight. Insane polish!',
        date: '6 days ago',
        plan: 'Lifetime',
        accentFrom: '#dc2626',
        accentTo: '#f43f5e',
      },
    ],
  },
];

export const TESTIMONIALS: TestimonialItem[] = [
  { id: 't1', tag: '@arjunxcorp', quote: 'Cleanest UI architecture I have deployed this year. ArjunX Core delivered immediately.', username: 'rex.dev', role: 'Verified Client', avatarInitials: 'RX', ringFrom: '#ef4444', ringTo: '#5865F2' },
  { id: 't2', tag: '@arjunxcorp', quote: 'Support team jumped on Discord and solved our integration question in under 5 minutes.', username: 'kairo_', role: 'Lifetime Partner', avatarInitials: 'KR', ringFrom: '#dc2626', ringTo: '#a855f7' },
  { id: 't3', tag: '@arjunxcorp', quote: 'Transparent pricing, sharp design, and zero bloat from checkout to setup.', username: 'nova.studio', role: 'Verified Client', avatarInitials: 'NV', ringFrom: '#f87171', ringTo: '#5865F2' },
  { id: 't4', tag: '@arjunxcorp', quote: 'Renewed our 30-day workspace tier for the fourth quarter. Consistently reliable.', username: 'shadow_ops', role: 'Returning Client', avatarInitials: 'SH', ringFrom: '#ef4444', ringTo: '#f59e0b' },
  { id: 't5', tag: '@arjunxcorp', quote: 'Live multi-currency pricing makes working with international clients effortless.', username: 'lucas.fx', role: 'Agency Lead', avatarInitials: 'LF', ringFrom: '#ef4444', ringTo: '#06b6d4' },
  { id: 't6', tag: '@arjunxcorp', quote: 'Best developer community around. Documentation is crisp and always current.', username: 'yash.codes', role: 'Verified Client', avatarInitials: 'YX', ringFrom: '#dc2626', ringTo: '#5865F2' },
  { id: 't7', tag: '@arjunxcorp', quote: 'Apex Studio saved us three full weeks of shader and motion engineering.', username: 'ryzen_lab', role: 'Product Designer', avatarInitials: 'RZ', ringFrom: '#f43f5e', ringTo: '#5865F2' },
  { id: 't8', tag: '@arjunxcorp', quote: 'Switched our automation stack to AX Neural — night and day performance.', username: 'mavi.ai', role: 'Verified Client', avatarInitials: 'MV', ringFrom: '#a855f7', ringTo: '#ef4444' },
  { id: 't9', tag: '@arjunxcorp', quote: 'Every release ships with clean notes and smooth backward compatibility.', username: 'tanishq_', role: 'Lifetime Partner', avatarInitials: 'TQ', ringFrom: '#ef4444', ringTo: '#5865F2' },
  { id: 't10', tag: '@arjunxcorp', quote: 'Real engineers answering tickets instead of canned scripts. Huge respect.', username: 'alvin.k', role: 'Verified Client', avatarInitials: 'AK', ringFrom: '#f97316', ringTo: '#5865F2' },
  { id: 't11', tag: '@arjunxcorp', quote: 'Mobile dock, lighting shaders, and instant cart state feel truly bespoke.', username: 'zora_ux', role: 'Frontend Lead', avatarInitials: 'ZX', ringFrom: '#ef4444', ringTo: '#ec4899' },
  { id: 't12', tag: '@arjunxcorp', quote: 'Zero downtime in months. ArjunXCorporation sets the bar for digital craft.', username: 'harsh.io', role: 'Returning Client', avatarInitials: 'HO', ringFrom: '#dc2626', ringTo: '#5865F2' },
];

export const ABOUT_STATS = [
  { label: 'Active Users', value: 12400, suffix: '+', decimals: 0 },
  { label: 'Shipped Releases', value: 150, suffix: '+', decimals: 0 },
  { label: 'Platform Uptime', value: 99.9, suffix: '%', decimals: 1 },
  { label: 'Live Support', value: 24, suffix: '/7', decimals: 0 },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-1',
    category: 'Solutions',
    question: 'What does ArjunXCorporation offer?',
    answer:
      'ArjunXCorporation builds and licenses six flagship digital products — ArjunX Core, AX Neural, Pulse Engine, ShieldX Vault, BridgeX Sync, and Apex Studio — available in flexible 7-day, 14-day, 30-day, and Lifetime tiers.',
  },
  {
    id: 'faq-2',
    category: 'Delivery',
    question: 'How quickly are digital orders delivered?',
    answer:
      'Orders are provisioned automatically as soon as checkout completes. Workspace access, downloads, and setup docs become available immediately in your portal.',
  },
  {
    id: 'faq-3',
    category: 'Payments',
    question: 'Which currencies are supported for pricing previews?',
    answer:
      'You can browse live converted pricing across 10 currencies (INR, USD, EUR, GBP, CAD, AUD, PKR, BDT, AED, and RUB) and 10 display languages using the Preferences button in the top bar.',
  },
  {
    id: 'faq-4',
    category: 'Custom Work',
    question: 'Do you take custom UI/UX or software commissions?',
    answer:
      'Yes! Reach out via our Contact page or Discord HQ server with your project scope, timeline, and references to schedule a custom quote with the ArjunXCorporation team.',
  },
  {
    id: 'faq-5',
    category: 'Support',
    question: 'How can I reach ArjunX support?',
    answer:
      'Click the floating red headset button in the bottom-right corner or visit our Contact page to jump straight to our live helpdesk, active 24/7.',
  },
  {
    id: 'faq-6',
    category: 'Licensing',
    question: 'Can a single license be shared across a whole company?',
    answer:
      'Standard plans cover one active owner or seat. If you need multi-seat or agency-wide redistribution rights, review the Reseller & Partner Plan or message us for a team license.',
  },
  {
    id: 'faq-7',
    category: 'Setup',
    question: 'What if I hit a configuration or build issue?',
    answer:
      'Check the product Highlights tab and documentation first, then open a ticket with your order ID and log snippet so an engineer can help resolve it directly.',
  },
  {
    id: 'faq-8',
    category: 'Updates',
    question: 'How often are products updated?',
    answer:
      'Active solutions receive continuous maintenance, UI polish, and compatibility updates announced directly in our Discord changelog channel.',
  },
  {
    id: 'faq-9',
    category: 'Licensing',
    question: 'Can I upgrade from a 30-day plan to Lifetime later?',
    answer:
      'Yes — reach out to support with your active order ID and we can apply an upgrade credit toward a Lifetime license.',
  },
  {
    id: 'faq-10',
    category: 'Refunds',
    question: 'What is the refund policy?',
    answer:
      'Every confirmed digital order is covered by our On-Time Delivery Money-Back Guarantee: if your order is not delivered within its stated window, open a ticket or contact us with your order ID for a full refund. Billing errors are always resolved promptly under our Terms of Service (Section 05).',
  },
];

export const LEGAL_DOCUMENTS: Record<string, LegalDocument> = {
  terms: {
    slug: 'terms',
    badge: 'Legal agreement',
    title: 'Terms of Service',
    subtitle: 'Please read these terms carefully before accessing ArjunXCorporation products or placing an order.',
    updatedAt: 'December 28, 2026',
    sections: [
      {
        number: '01',
        title: 'Acceptance of Terms',
        paragraphs: [
          'By browsing or ordering from ArjunXCorporation, you agree to comply with these Terms of Service and all linked policies, including our Privacy Policy, Community Rules, and Client Rules.',
        ],
      },
      {
        number: '02',
        title: 'Digital Products & Delivery',
        paragraphs: [
          'All catalog items are digital licenses, software toolkits, or creative assets delivered electronically. Prices may be previewed in multiple currencies via the site switcher; final settlement occurs in the configured checkout gateway.',
        ],
        bullets: [
          'Confirm your email and contact handle before submitting an order.',
          'Keep your confirmation reference handy for upgrade requests or support.',
        ],
      },
      {
        number: '03',
        title: 'Account & License Responsibility',
        paragraphs: [
          'You are responsible for safeguarding credentials and licenses issued to your account. Unauthorized resale, redistribution, or public leakage may result in revocation.',
        ],
      },
      {
        number: '04',
        title: 'Availability & Continuous Updates',
        paragraphs: [
          'We target 99.9% platform uptime, though scheduled maintenance windows may occur to ship features, harden security, or upgrade infrastructure.',
        ],
      },
      {
        number: '05',
        title: 'On-Time Delivery & Money-Back Guarantee',
        paragraphs: [
          'Digital orders confirmed through ArjunXCorporation are backed by our 100% on-time delivery guarantee. If a paid order fails to deliver inside the promised fulfillment window, you are eligible for a full refund.',
        ],
        bullets: [
          'Submit your order number and account email via Discord or kahararjun537@gmail.com to initiate a claim.',
          'Verified non-delivery refunds are processed back to the original payment method without extra fees.',
          'This guarantee does not cover completed deliveries that have already been provisioned and accessed.',
        ],
      },
    ],
  },
  'reseller-terms': {
    slug: 'reseller-terms',
    badge: 'Partner program',
    title: 'Reseller & Partner Plan',
    subtitle: 'Eligibility standards, brand guidelines, and volume tiers for authorized ArjunXCorporation partners.',
    updatedAt: 'December 28, 2026',
    sections: [
      {
        number: '01',
        title: 'Authorized Partner Status',
        paragraphs: [
          'Partner accounts are approved individually after review. Only verified partners listed by ArjunXCorporation may distribute licensed seats on our behalf.',
        ],
      },
      {
        number: '02',
        title: 'Pricing & Brand Integrity',
        paragraphs: [
          'Partners agree to follow published pricing bands, present accurate descriptions, and never impersonate official ArjunXCorporation engineering channels.',
        ],
      },
      {
        number: '03',
        title: 'Volume Allocations & Escalations',
        paragraphs: [
          'Qualifying agencies and partners receive volume pricing tiers plus direct escalation access for client technical questions.',
        ],
      },
    ],
  },
  privacy: {
    slug: 'privacy',
    badge: 'Data protection',
    title: 'Privacy Policy',
    subtitle: 'How ArjunXCorporation approaches minimal data collection, zero-log handling, and user privacy.',
    updatedAt: 'December 28, 2026',
    sections: [
      {
        number: '01',
        title: 'Data Minimization',
        paragraphs: [
          'We collect only the minimum details needed to fulfill orders, persist local UI preferences (currency, language, and cart state), and answer support inquiries.',
        ],
      },
      {
        number: '02',
        title: 'Browser Storage',
        paragraphs: [
          'This web app stores cart selections, preferred currency, and language locally in your browser using localStorage so your experience persists smoothly between sessions.',
        ],
      },
      {
        number: '03',
        title: 'Retention & Removal',
        paragraphs: [
          'You can clear local preferences at any time via your browser settings or request deletion of account-level support records through our official Contact page.',
        ],
      },
    ],
  },
  rules: {
    slug: 'rules',
    badge: 'Community policy',
    title: 'Community Rules',
    subtitle: 'Shared standards keeping the ArjunXCorporation community constructive, welcoming, and secure.',
    updatedAt: 'December 28, 2026',
    sections: [
      {
        number: '01',
        title: 'Respect Fellow Builders',
        paragraphs: [
          'Treat every member and staff engineer with respect. Harassment, hate speech, doxxing, or coordinated spam results in immediate removal.',
        ],
      },
      {
        number: '02',
        title: 'No Unsolicited Promotion',
        paragraphs: [
          'Do not spam external links, unverified tools, or competing storefronts inside official channels or member direct messages.',
        ],
      },
      {
        number: '03',
        title: 'Use Official Support Tickets',
        paragraphs: [
          'Submit billing lookups, private configs, and troubleshooting logs inside verified tickets rather than public chat rooms.',
        ],
      },
    ],
  },
  'client-rules': {
    slug: 'client-rules',
    badge: 'Client policy',
    title: 'Client Rules',
    subtitle: 'Operational guidelines covering license hygiene, seat transfers, and fair usage for active customers.',
    updatedAt: 'December 28, 2026',
    sections: [
      {
        number: '01',
        title: 'One Seat, One Owner',
        paragraphs: [
          'Sharing, renting, or publicly leaking active license keys invalidates support warranties and may permanently revoke access.',
        ],
      },
      {
        number: '02',
        title: 'Clear Support Requests',
        paragraphs: [
          'Include your order reference and a concise description when requesting upgrades, seat transfers, or technical assistance.',
        ],
      },
      {
        number: '03',
        title: 'Disputes & Billing',
        paragraphs: [
          'Contact our support team first to resolve any billing issue. Filing bad-faith chargebacks results in permanent restriction.',
        ],
      },
    ],
  },
  'osint-terms': {
    slug: 'osint-terms',
    badge: 'OSINT legal agreement',
    title: 'OSINT Terms & Acceptable Use',
    subtitle:
      'Binding terms, lawful-use obligations, scope limitations, and zero-tolerance prohibitions governing all ArjunXCorporation open-source intelligence services.',
    updatedAt: 'December 28, 2026',
    sections: [
      {
        number: '01',
        title: 'Scope & Open-Source Definition',
        paragraphs: [
          'ArjunXCorporation provides research and defensive analysis derived exclusively from Open-Source Intelligence (OSINT) — meaning information that is publicly available, lawfully indexed, or explicitly authorized for review by the asset owner.',
          'We do not access private accounts, bypass authentication, exploit vulnerabilities, purchase breached datasets, or use covert or intrusive collection techniques.',
        ],
      },
      {
        number: '02',
        title: 'Client Eligibility & Verification',
        paragraphs: [
          'By requesting any OSINT service, you represent that you are at least 18 years old (or the age of majority in your jurisdiction), have full legal authority to commission the review, and agree to provide reasonable identity and contact verification prior to engagement acceptance.',
        ],
        bullets: [
          'Requests submitted under false identity or misleading pretext are rejected immediately.',
          'Asset-owner audits require reasonable proof of ownership or written authorization.',
        ],
      },
      {
        number: '03',
        title: 'Lawful Purpose Representation',
        paragraphs: [
          'You agree to use any deliverable solely for lawful, legitimate purposes such as brand protection, fraud prevention, corporate public due diligence, defensive risk review, or evidence preservation for authorized legal/abuse reporting.',
          'You remain solely responsible for compliance with all applicable local, national, and international laws in your jurisdiction — including privacy, data protection, employment, housing, credit, and anti-harassment laws.',
        ],
      },
      {
        number: '04',
        title: 'Prohibited Activities (Zero Tolerance)',
        paragraphs: [
          'The following uses are strictly prohibited and result in immediate refusal, termination without refund, and permanent account suspension:',
        ],
        bullets: [
          'Doxxing, stalking, tracking, harassment, extortion, blackmail, defamation, or physical harm.',
          'Unauthorized access, social engineering, phishing, credential stuffing, or bypassing privacy controls.',
          'Requesting or distributing non-public, leaked, stolen, or illegally brokered personal data.',
          'Research targeting minors or facilitating unlawful discrimination or surveillance.',
          'Using reports for regulated consumer eligibility decisions (credit, tenancy, or employment screening) where prohibited by law.',
        ],
      },
      {
        number: '05',
        title: 'Accuracy, Limitations & No Legal Advice',
        paragraphs: [
          'Open-source records may be incomplete, outdated, spoofed, or ambiguous. ArjunXCorporation grades findings by confidence level (Verified, Corroborated, Unconfirmed) and explicitly documents unknowns, but does not warrant completeness or absolute accuracy.',
          'Deliverables are informational research summaries only and do not constitute legal advice, law-enforcement findings, or certified forensic testimony.',
        ],
      },
      {
        number: '06',
        title: 'Confidentiality, Data Handling & Retention',
        paragraphs: [
          'Client identities, approved scopes, and completed reports are treated as confidential and are never sold, published, or reused across unrelated engagements.',
          'Working notes and captured public artifacts are retained only as needed and scheduled for purge within 30 days of delivery unless a shorter period or lawful preservation hold is agreed in writing.',
        ],
      },
      {
        number: '07',
        title: 'Right to Refuse, Fees & Suspension',
        paragraphs: [
          'ArjunXCorporation reserves the sole right to decline, pause, or terminate any engagement at any time — including after intake — if a request raises legal, safety, ethical, or scope-integrity concerns.',
          'Fees cover research effort and documented methodology, not guaranteed outcomes. Confirmed custom scopes are non-refundable once research has commenced unless otherwise stated in writing.',
        ],
      },
      {
        number: '08',
        title: 'Indemnification & Limitation of Liability',
        paragraphs: [
          'You agree to indemnify and hold harmless ArjunXCorporation and its contributors from any claims, losses, penalties, or expenses arising from your breach of these Terms, misrepresentation of lawful authority, or misuse of any deliverable.',
          'To the maximum extent permitted by law, ArjunXCorporation shall not be liable for indirect, incidental, consequential, or punitive damages, and aggregate liability for any engagement shall not exceed the fees paid for that specific engagement.',
        ],
      },
    ],
  },
  'osint-docs': {
    slug: 'osint-docs',
    badge: 'OSINT documentation',
    title: 'OSINT Service Documentation',
    subtitle:
      'Operational manual detailing intake verification, research methodology, confidence grading, deliverable formatting, and data-retention controls.',
    updatedAt: 'December 28, 2026',
    sections: [
      {
        number: '01',
        title: 'Request Intake Checklist',
        paragraphs: [
          'To prevent delays during screening, submit the following details via official Contact channels before any research begins:',
        ],
        bullets: [
          'Requester name, verified email address, and organization (if applicable).',
          'Exact stated lawful purpose and applicable jurisdiction.',
          'Specific public identifiers in scope (e.g., domain, public brand handle, registered business name).',
          'Proof of authorization or ownership when requesting defensive footprint audits.',
          'Desired turnaround window and preferred redaction or retention preferences.',
        ],
      },
      {
        number: '02',
        title: 'Source Collection Standards',
        paragraphs: [
          'Only passive, open, publicly accessible sources may be queried. Analysts must preserve source URLs, UTC capture timestamps, and unedited visual captures when compiling verifiable findings.',
        ],
      },
      {
        number: '03',
        title: 'Confidence Grading Rubric',
        paragraphs: [
          'Every material finding is tagged explicitly so downstream reviewers can weigh certainty accurately:',
        ],
        bullets: [
          'Verified — Directly observed on an authoritative primary public source or official record.',
          'Corroborated — Independently supported by two or more distinct public sources.',
          'Unconfirmed / Lead — Single-source or inconclusive public indicator; requires independent validation.',
        ],
      },
      {
        number: '04',
        title: 'Report Structure & Formatting',
        paragraphs: [
          'Standard deliverables follow a four-part structure designed for clarity and auditability:',
        ],
        bullets: [
          'Executive Summary (scope recap, key verified findings, risk summary).',
          'Structured Findings Table (observations separated from analytical inferences).',
          'Defensive Recommendations / Next Steps (where applicable).',
          'Source Appendix & Explicit Limitations (UTC timestamps, URLs, unknowns, redacted fields).',
        ],
      },
      {
        number: '05',
        title: 'Storage, Purge & Support',
        paragraphs: [
          'Final reports are delivered through private agreed channels. Working artifacts are scheduled for deletion 30 days after final handoff. Clients may request immediate post-delivery deletion at any time by emailing kahararjun537@gmail.com.',
        ],
      },
    ],
  },
};
