export interface ApiUser {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  oauthProvider: string | null;
  createdAt: string;
}

export interface ApiAuthStats {
  ordersCount: number;
  paidOrdersCount: number;
  activeLicenses: number;
  cartCount: number;
}

export interface ApiAppConfig {
  paymentsMode: 'razorpay' | 'sandbox';
  razorpayKeyId: string | null;
  smtpEnabled: boolean;
  discordOAuthEnabled: boolean;
  googleOAuthEnabled: boolean;
  discordWebhookEnabled?: boolean;
}

export interface ApiDiscordCommunity {
  ok: boolean;
  inviteUrl: string;
  name: string | null;
  iconUrl: string | null;
  memberCount: number | null;
  onlineCount: number | null;
}

export interface ApiFxRates {
  ok: boolean;
  source: 'live' | 'fallback';
  updatedAt: string | null;
  rates: Record<string, number>;
}

export interface ApiCartItem {
  productSlug: string;
  productName: string;
  image: string;
  planId: string;
  planLabel: string;
  unitPriceInr: number;
  quantity: number;
}

export interface ApiCartResponse {
  items: ApiCartItem[];
  subtotalInr: number;
  totalCount: number;
}

export interface ApiLicense {
  id: string;
  key: string;
  productSlug: string;
  productName: string;
  planId: string;
  planLabel: string;
  issuedAt: string;
  expiresAt: string | null;
  status: string;
}

export interface ApiOrderItem {
  productSlug: string;
  productName: string;
  image: string;
  planId: string;
  planLabel: string;
  durationDays: number | null;
  unitPriceInr: number;
  quantity: number;
}

export interface ApiOrder {
  id: string;
  orderNumber: string;
  userId: string;
  userEmail: string;
  currency: string;
  subtotalInr: number;
  totalInr: number;
  status: 'pending' | 'paid';
  sourceMode: 'cart' | 'single';
  paymentProvider: 'razorpay' | 'sandbox';
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  items: ApiOrderItem[];
  licenses: ApiLicense[];
  createdAt: string;
  paidAt: string | null;
}

export interface ApiCheckoutResponse {
  mode: 'razorpay' | 'sandbox';
  order: ApiOrder;
  razorpay?: {
    keyId: string;
    orderId: string;
    amount: number;
    currency: string;
    name: string;
    description: string;
    prefill: { name: string; email: string };
  };
}

export interface ApiAdminOverview {
  usersCount: number;
  totalOrders: number;
  paidOrders: number;
  revenueInr: number;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    userEmail: string;
    totalInr: number;
    status: string;
    paymentProvider: string;
    itemCount: number;
    createdAt: string;
  }>;
}

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(path, {
    credentials: 'include',
    headers: {
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...init.headers,
    },
    ...init,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      data?.error || `Request failed (${res.status})`,
      res.status,
      data?.code
    );
  }
  return data as T;
}

export const api = {
  getConfig: () => request<ApiAppConfig>('/api/config'),
  getDiscordCommunity: () => request<ApiDiscordCommunity>('/api/community/discord'),
  getFxRates: () => request<ApiFxRates>('/api/rates'),

  auth: {
    me: () => request<{ user: ApiUser; stats: ApiAuthStats }>('/api/auth/me'),
    signup: (payload: { name: string; email: string; password: string; remember?: boolean }) =>
      request<{ user: ApiUser }>('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    login: (payload: { email: string; password: string; remember?: boolean }) =>
      request<{ user: ApiUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
    changePassword: (payload: { currentPassword: string; newPassword: string }) =>
      request<{ ok: boolean; message: string }>('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    forgotPassword: (email: string) =>
      request<{ ok: boolean; message: string; devResetUrl?: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      }),
    resetPassword: (payload: { token: string; newPassword: string }) =>
      request<{ ok: boolean; message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  },

  cart: {
    get: () => request<ApiCartResponse>('/api/cart'),
    addItem: (payload: { productSlug: string; planId: string; quantity?: number }) =>
      request<ApiCartResponse>('/api/cart/items', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    removeItem: (payload: { productSlug: string; planId: string }) =>
      request<ApiCartResponse>('/api/cart/items', {
        method: 'DELETE',
        body: JSON.stringify(payload),
      }),
    merge: (items: Array<{ productSlug: string; planId: string; quantity: number }>) =>
      request<ApiCartResponse>('/api/cart/merge', {
        method: 'POST',
        body: JSON.stringify({ items }),
      }),
    clear: () => request<ApiCartResponse>('/api/cart', { method: 'DELETE' }),
  },

  orders: {
    list: () => request<{ orders: ApiOrder[] }>('/api/orders'),
    checkout: (
      payload:
        | { mode: 'cart'; currency?: string }
        | { mode: 'single'; productSlug: string; planId: string; quantity?: number; currency?: string }
    ) =>
      request<ApiCheckoutResponse>('/api/orders/checkout', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    verify: (payload: {
      orderId: string;
      razorpayOrderId: string;
      razorpayPaymentId: string;
      razorpaySignature: string;
    }) =>
      request<{ ok: boolean; order: ApiOrder }>('/api/orders/verify', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  },

  admin: {
    overview: () => request<ApiAdminOverview>('/api/admin/overview'),
  },
};
