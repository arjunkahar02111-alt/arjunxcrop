import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, ApiError, type ApiAppConfig, type ApiAuthStats, type ApiUser } from '../lib/api';

interface AuthContextValue {
  user: ApiUser | null;
  stats: ApiAuthStats | null;
  appConfig: ApiAppConfig;
  loading: boolean;
  isAuthenticated: boolean;
  refreshAuth: () => Promise<ApiUser | null>;
  login: (email: string, password: string, remember?: boolean) => Promise<ApiUser>;
  signup: (name: string, email: string, password: string, remember?: boolean, ref?: string) => Promise<ApiUser>;
  logout: () => Promise<void>;
}

const DEFAULT_CONFIG: ApiAppConfig = {
  paymentsMode: 'sandbox',
  razorpayKeyId: null,
  smtpEnabled: false,
  discordOAuthEnabled: false,
  googleOAuthEnabled: false,
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [stats, setStats] = useState<ApiAuthStats | null>(null);
  const [appConfig, setAppConfig] = useState<ApiAppConfig>(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(true);

  const refreshAuth = useCallback(async () => {
    try {
      const cfg = await api.getConfig();
      setAppConfig(cfg);
    } catch {
      // keep last known config
    }
    try {
      const data = await api.auth.session();
      if (data.authenticated && data.user) {
        setUser(data.user);
        setStats(data.stats);
        return data.user;
      }
      setUser(null);
      setStats(null);
      return null;
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setUser(null);
        setStats(null);
        return null;
      }
      setUser(null);
      setStats(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const cfg = await api.getConfig();
        if (active) setAppConfig(cfg);
      } catch {
        // Keep safe defaults if API is temporarily unreachable
      }
      if (active) {
        await refreshAuth();
        setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [refreshAuth]);

  const login = useCallback(
    async (email: string, password: string, remember = true) => {
      const res = await api.auth.login({ email, password, remember });
      setUser(res.user);
      await refreshAuth();
      return res.user;
    },
    [refreshAuth]
  );

  const signup = useCallback(
    async (name: string, email: string, password: string, remember = true, ref?: string) => {
      const res = await api.auth.signup({ name, email, password, remember, ref });
      setUser(res.user);
      await refreshAuth();
      return res.user;
    },
    [refreshAuth]
  );

  const logout = useCallback(async () => {
    try {
      await api.auth.logout();
    } finally {
      setUser(null);
      setStats(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        stats,
        appConfig,
        loading,
        isAuthenticated: Boolean(user),
        refreshAuth,
        login,
        signup,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
