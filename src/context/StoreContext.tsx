import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  CURRENCIES,
  LANGUAGES,
  UI_TRANSLATIONS,
  type CurrencyCode,
  type CurrencyConfig,
  type LanguageCode,
  type LanguageConfig,
} from '../data/siteConfig';
import { api, type ApiDiscordCommunity } from '../lib/api';
import { useAuth } from './AuthContext';
import { formatPrice } from '../utils/format';

export interface CartEntry {
  productSlug: string;
  productName: string;
  image: string;
  planId: string;
  planLabel: string;
  unitPriceInr: number;
  quantity: number;
}

interface StoreContextValue {
  currency: CurrencyConfig;
  setCurrencyCode: (code: CurrencyCode) => void;
  language: LanguageConfig;
  setLanguageCode: (code: LanguageCode) => void;
  t: (typeof UI_TRANSLATIONS)['en'];
  format: (priceInr: number) => string;
  fxLive: boolean;
  discordInfo: ApiDiscordCommunity | null;
  cart: CartEntry[];
  cartCount: number;
  cartSubtotalInr: number;
  addToCart: (entry: Omit<CartEntry, 'quantity'>) => Promise<void>;
  removeFromCart: (productSlug: string, planId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  syncCartFromServer: () => Promise<void>;
  prefsOpen: boolean;
  setPrefsOpen: (open: boolean) => void;
  prefsInitialTab: 'currency' | 'language';
  openPrefs: (tab?: 'currency' | 'language') => void;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  lightboxImage: { src: string; alt: string } | null;
  setLightboxImage: (img: { src: string; alt: string } | null) => void;
}

const STORAGE_KEYS = {
  currency: 'arjunx.currency',
  language: 'arjunx.language',
  cart: 'arjunx.cart',
};

const StoreContext = createContext<StoreContextValue | null>(null);

function loadLocalCart(): CartEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.cart);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const prevUserIdRef = useRef<string | null>(null);

  const [currencyCode, setCurrencyCodeState] = useState<CurrencyCode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.currency) as CurrencyCode | null;
      if (saved && CURRENCIES.some((c) => c.code === saved)) return saved;
    } catch {
      // ignore storage errors
    }
    return 'INR';
  });

  const [languageCode, setLanguageCodeState] = useState<LanguageCode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.language) as LanguageCode | null;
      if (saved && LANGUAGES.some((l) => l.code === saved)) return saved;
    } catch {
      // ignore storage errors
    }
    return 'en';
  });

  const [cart, setCart] = useState<CartEntry[]>(loadLocalCart);
  const [liveRates, setLiveRates] = useState<Record<string, number> | null>(null);
  const [fxLive, setFxLive] = useState(false);
  const [discordInfo, setDiscordInfo] = useState<ApiDiscordCommunity | null>(null);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [prefsInitialTab, setPrefsInitialTab] = useState<'currency' | 'language'>('currency');
  const [commandOpen, setCommandOpen] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<{ src: string; alt: string } | null>(null);

  // Fetch real live FX rates & Discord community counts from backend proxy
  useEffect(() => {
    let active = true;
    api
      .getFxRates()
      .then((res) => {
        if (!active) return;
        if (res.rates && typeof res.rates === 'object') {
          setLiveRates(res.rates);
          setFxLive(res.source === 'live');
        }
      })
      .catch(() => {
        // Fallback rates remain active
      });

    api
      .getDiscordCommunity()
      .then((res) => {
        if (active && res.ok) setDiscordInfo(res);
      })
      .catch(() => {
        // Optional live widget — silent fallback
      });

    return () => {
      active = false;
    };
  }, []);

  const currency = useMemo(() => {
    const base = CURRENCIES.find((c) => c.code === currencyCode) ?? CURRENCIES[0];
    const dynamicRate = liveRates?.[base.code];
    if (typeof dynamicRate === 'number' && Number.isFinite(dynamicRate) && dynamicRate > 0) {
      return { ...base, rateFromInr: dynamicRate };
    }
    return base;
  }, [currencyCode, liveRates]);

  const language = useMemo(
    () => LANGUAGES.find((l) => l.code === languageCode) ?? LANGUAGES[0],
    [languageCode]
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.currency, currencyCode);
    } catch {
      // ignore
    }
  }, [currencyCode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.language, languageCode);
    } catch {
      // ignore
    }
    document.documentElement.lang = languageCode;
    document.documentElement.dir = language.rtl ? 'rtl' : 'ltr';
  }, [languageCode, language.rtl]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  const syncCartFromServer = useCallback(async () => {
    try {
      const serverCart = await api.cart.get();
      setCart(serverCart.items);
    } catch {
      // keep existing cart if request fails
    }
  }, []);

  // Merge guest localStorage cart into server cart on sign-in
  useEffect(() => {
    if (authLoading) return;
    const prevId = prevUserIdRef.current;
    const nextId = user?.id ?? null;

    if (nextId && nextId !== prevId) {
      const localItems = loadLocalCart();
      (async () => {
        try {
          if (localItems.length > 0) {
            const merged = await api.cart.merge(
              localItems.map((i) => ({
                productSlug: i.productSlug,
                planId: i.planId,
                quantity: i.quantity,
              }))
            );
            setCart(merged.items);
          } else {
            const serverCart = await api.cart.get();
            setCart(serverCart.items);
          }
        } catch {
          // keep local state if sync fails
        }
      })();
    }

    prevUserIdRef.current = nextId;
  }, [user, authLoading]);

  useEffect(() => {
    if (lightboxImage) {
      document.body.classList.add('lightbox-open', 'scroll-locked');
    } else {
      document.body.classList.remove('lightbox-open', 'scroll-locked');
    }
    return () => {
      document.body.classList.remove('lightbox-open', 'scroll-locked');
    };
  }, [lightboxImage]);

  const addToCart = useCallback(
    async (entry: Omit<CartEntry, 'quantity'>) => {
      if (user) {
        try {
          const updated = await api.cart.addItem({
            productSlug: entry.productSlug,
            planId: entry.planId,
            quantity: 1,
          });
          setCart(updated.items);
          return;
        } catch {
          // fall back to local update if network blips
        }
      }

      setCart((prev) => {
        const idx = prev.findIndex(
          (item) => item.productSlug === entry.productSlug && item.planId === entry.planId
        );
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
          return next;
        }
        return [...prev, { ...entry, quantity: 1 }];
      });
    },
    [user]
  );

  const removeFromCart = useCallback(
    async (productSlug: string, planId: string) => {
      if (user) {
        try {
          const updated = await api.cart.removeItem({ productSlug, planId });
          setCart(updated.items);
          return;
        } catch {
          // fallback
        }
      }
      setCart((prev) =>
        prev.filter((item) => !(item.productSlug === productSlug && item.planId === planId))
      );
    },
    [user]
  );

  const clearCart = useCallback(async () => {
    if (user) {
      try {
        await api.cart.clear();
      } catch {
        // ignore
      }
    }
    setCart([]);
  }, [user]);

  const openPrefs = (tab: 'currency' | 'language' = 'currency') => {
    setPrefsInitialTab(tab);
    setPrefsOpen(true);
  };

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const cartSubtotalInr = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPriceInr * item.quantity, 0),
    [cart]
  );

  const value: StoreContextValue = {
    currency,
    setCurrencyCode: setCurrencyCodeState,
    language,
    setLanguageCode: setLanguageCodeState,
    t: UI_TRANSLATIONS[languageCode],
    format: (priceInr: number) => formatPrice(priceInr, currency),
    fxLive,
    discordInfo,
    cart,
    cartCount,
    cartSubtotalInr,
    addToCart,
    removeFromCart,
    clearCart,
    syncCartFromServer,
    prefsOpen,
    setPrefsOpen,
    prefsInitialTab,
    openPrefs,
    commandOpen,
    setCommandOpen,
    lightboxImage,
    setLightboxImage,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
