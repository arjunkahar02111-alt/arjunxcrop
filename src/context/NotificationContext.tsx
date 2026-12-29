import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { api, type ApiNotificationItem } from '../lib/api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const GUEST_DISMISSED_KEY = 'arjunx.dismissed_notifications';
const GUEST_READ_KEY = 'arjunx.read_notifications';
const SHOWN_TOASTS_KEY = 'arjunx.shown_toast_notifications';

function readIdSet(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((x): x is string => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function writeIdSet(key: string, set: Set<string>) {
  try {
    localStorage.setItem(key, JSON.stringify([...set].slice(-120)));
  } catch {
    // ignore quota errors
  }
}

interface NotificationContextValue {
  items: ApiNotificationItem[];
  unreadCount: number;
  activeBanner: ApiNotificationItem | null;
  activePopup: ApiNotificationItem | null;
  refresh: () => Promise<void>;
  markRead: (id: string) => Promise<void>;
  dismiss: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, user } = useAuth();
  const { showToast } = useToast();

  const [rawItems, setRawItems] = useState<ApiNotificationItem[]>([]);
  const [guestReadIds, setGuestReadIds] = useState<Set<string>>(() => readIdSet(GUEST_READ_KEY));
  const [guestDismissedIds, setGuestDismissedIds] = useState<Set<string>>(() =>
    readIdSet(GUEST_DISMISSED_KEY)
  );
  const shownToastsRef = useRef<Set<string>>(readIdSet(SHOWN_TOASTS_KEY));

  const fetchActive = useCallback(async () => {
    try {
      const res = await api.notifications.active();
      const incoming = res.items || [];
      setRawItems(incoming);

      // Fire live toast notifications once per unique notification ID
      for (const item of incoming) {
        if (item.displayType !== 'toast') continue;
        if (item.isDismissed || item.isRead) continue;
        if (shownToastsRef.current.has(item.id)) continue;
        if (guestDismissedIds.has(item.id)) continue;

        shownToastsRef.current.add(item.id);
        writeIdSet(SHOWN_TOASTS_KEY, shownToastsRef.current);

        showToast({
          title: item.title,
          description: item.message,
          variant:
            item.tone === 'success'
              ? 'success'
              : item.tone === 'urgent' || item.tone === 'warning'
                ? 'error'
                : 'info',
          durationMs: 6500,
        });
      }
    } catch {
      // Quietly ignore transient network failures
    }
  }, [showToast, guestDismissedIds]);

  // Fetch on mount, auth switch, tab focus, and gentle 45s poll
  useEffect(() => {
    void fetchActive();
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void fetchActive();
      }
    }, 45000);
    const onFocus = () => void fetchActive();
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [fetchActive, isAuthenticated, user?.id]);

  // Merge MongoDB read/dismiss flags (members) with localStorage (guests)
  const items = useMemo(
    () =>
      rawItems.map((n) => ({
        ...n,
        isRead: isAuthenticated ? n.isRead : n.isRead || guestReadIds.has(n.id),
        isDismissed: isAuthenticated
          ? n.isDismissed
          : n.isDismissed || guestDismissedIds.has(n.id),
      })),
    [rawItems, isAuthenticated, guestReadIds, guestDismissedIds]
  );

  const unreadCount = useMemo(
    () => items.filter((n) => !n.isRead).length,
    [items]
  );

  // Personal messages take priority over global announcements
  const activeBanner = useMemo(() => {
    const candidates = items.filter((n) => n.displayType === 'banner' && !n.isDismissed);
    return candidates.find((n) => n.targetScope === 'user') || candidates[0] || null;
  }, [items]);

  const activePopup = useMemo(() => {
    const candidates = items.filter((n) => n.displayType === 'popup' && !n.isDismissed);
    return candidates.find((n) => n.targetScope === 'user') || candidates[0] || null;
  }, [items]);

  const markRead = useCallback(
    async (id: string) => {
      if (!isAuthenticated) {
        setGuestReadIds((prev) => {
          const next = new Set(prev);
          next.add(id);
          writeIdSet(GUEST_READ_KEY, next);
          return next;
        });
        return;
      }
      setRawItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
      try {
        await api.notifications.ack(id, 'read');
      } catch {
        // leave optimistic state
      }
    },
    [isAuthenticated]
  );

  const dismiss = useCallback(
    async (id: string) => {
      if (!isAuthenticated) {
        setGuestDismissedIds((prev) => {
          const next = new Set(prev);
          next.add(id);
          writeIdSet(GUEST_DISMISSED_KEY, next);
          return next;
        });
        setGuestReadIds((prev) => {
          const next = new Set(prev);
          next.add(id);
          writeIdSet(GUEST_READ_KEY, next);
          return next;
        });
        return;
      }
      setRawItems((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true, isDismissed: true } : n))
      );
      try {
        await api.notifications.ack(id, 'dismiss');
      } catch {
        // leave optimistic state
      }
    },
    [isAuthenticated]
  );

  const markAllRead = useCallback(async () => {
    if (!isAuthenticated) {
      setGuestReadIds((prev) => {
        const next = new Set(prev);
        for (const n of rawItems) next.add(n.id);
        writeIdSet(GUEST_READ_KEY, next);
        return next;
      });
      return;
    }
    setRawItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    try {
      await api.notifications.readAll();
    } catch {
      // ignore
    }
  }, [isAuthenticated, rawItems]);

  return (
    <NotificationContext.Provider
      value={{
        items,
        unreadCount,
        activeBanner,
        activePopup,
        refresh: fetchActive,
        markRead,
        dismiss,
        markAllRead,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications(): NotificationContextValue {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used inside NotificationProvider');
  return ctx;
}
