/**
 * Authoritative server-side catalog.
 * Checkout ALWAYS resolves prices and durations from this module — never from client payloads.
 */
export const CATALOG_PRODUCTS = [
  {
    slug: 'arjunx-core',
    name: 'ArjunX Core',
    shortTag: 'Flagship Suite',
    category: 'Flagship',
    image: '/products/elite.jpg',
    plans: [
      { id: '7d', label: '7 Days', durationDays: 7, priceInr: 499 },
      { id: '14d', label: '14 Days', durationDays: 14, priceInr: 899 },
      { id: '30d', label: '30 Days', durationDays: 30, priceInr: 1499, badge: 'BEST' },
      { id: 'life', label: 'Lifetime', durationDays: null, priceInr: 4499 },
    ],
  },
  {
    slug: 'ax-neural',
    name: 'AX Neural',
    shortTag: 'AI Automation',
    category: 'Automation',
    image: '/products/internal.jpg',
    plans: [
      { id: '7d', label: '7 Days', durationDays: 7, priceInr: 699 },
      { id: '14d', label: '14 Days', durationDays: 14, priceInr: 1299 },
      { id: '30d', label: '30 Days', durationDays: 30, priceInr: 2199, badge: 'BEST' },
      { id: 'life', label: 'Lifetime', durationDays: null, priceInr: 5999 },
    ],
  },
  {
    slug: 'pulse-engine',
    name: 'Pulse Engine',
    shortTag: 'Performance',
    category: 'Flagship',
    image: '/products/silent-aim.jpg',
    plans: [
      { id: '7d', label: '7 Days', durationDays: 7, priceInr: 399 },
      { id: '14d', label: '14 Days', durationDays: 14, priceInr: 749 },
      { id: '30d', label: '30 Days', durationDays: 30, priceInr: 1299, badge: 'BEST' },
      { id: 'life', label: 'Lifetime', durationDays: null, priceInr: 3799 },
    ],
  },
  {
    slug: 'shieldx-vault',
    name: 'ShieldX Vault',
    shortTag: 'Security Kit',
    category: 'Utility',
    image: '/products/cover-silent-aim.svg',
    plans: [
      { id: '7d', label: '7 Days', durationDays: 7, priceInr: 599 },
      { id: '14d', label: '14 Days', durationDays: 14, priceInr: 1099 },
      { id: '30d', label: '30 Days', durationDays: 30, priceInr: 1799, badge: 'BEST' },
      { id: 'life', label: 'Lifetime', durationDays: null, priceInr: 4999 },
    ],
  },
  {
    slug: 'bridgex-sync',
    name: 'BridgeX Sync',
    shortTag: 'Cloud Utility',
    category: 'Utility',
    image: '/products/uid-bypass.svg',
    plans: [
      { id: '7d', label: '7 Days', durationDays: 7, priceInr: 349 },
      { id: '14d', label: '14 Days', durationDays: 14, priceInr: 649 },
      { id: '30d', label: '30 Days', durationDays: 30, priceInr: 1099, badge: 'BEST' },
      { id: 'life', label: 'Lifetime', durationDays: null, priceInr: 2999 },
    ],
  },
  {
    slug: 'apex-studio',
    name: 'Apex Studio',
    shortTag: 'UI/UX Pack',
    category: 'Automation',
    image: '/products/aimkill.svg',
    plans: [
      { id: '7d', label: '7 Days', durationDays: 7, priceInr: 799 },
      { id: '14d', label: '14 Days', durationDays: 14, priceInr: 1499 },
      { id: '30d', label: '30 Days', durationDays: 30, priceInr: 2499, badge: 'BEST' },
      { id: 'life', label: 'Lifetime', durationDays: null, priceInr: 6499 },
    ],
  },
];

export const CURRENCY_RATES = {
  INR: { symbol: '₹', rateFromInr: 1, decimals: 0 },
  USD: { symbol: '$', rateFromInr: 0.012, decimals: 2 },
  EUR: { symbol: '€', rateFromInr: 0.011, decimals: 2 },
  GBP: { symbol: '£', rateFromInr: 0.0095, decimals: 2 },
  CAD: { symbol: 'C$', rateFromInr: 0.0165, decimals: 2 },
  AUD: { symbol: 'A$', rateFromInr: 0.0185, decimals: 2 },
  PKR: { symbol: 'Rs ', rateFromInr: 3.34, decimals: 0 },
  BDT: { symbol: '৳', rateFromInr: 1.44, decimals: 0 },
  AED: { symbol: 'AED ', rateFromInr: 0.044, decimals: 2 },
  RUB: { symbol: '₽', rateFromInr: 1.16, decimals: 0 },
};

export function resolveCatalogItem(productSlug, planId) {
  const product = CATALOG_PRODUCTS.find((p) => p.slug === productSlug);
  if (!product) return null;
  const plan = product.plans.find((pl) => pl.id === planId);
  if (!plan) return null;
  return { product, plan };
}

export function formatInr(amountInr) {
  return `₹${Math.round(amountInr).toLocaleString('en-US')}`;
}
