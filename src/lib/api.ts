export interface ApiUser {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  osintTokens?: number;
  oauthProvider: string | null;
  createdAt: string;
}

export interface ApiAuthStats {
  ordersCount: number;
  paidOrdersCount: number;
  activeLicenses: number;
  cartCount: number;
}

export interface ApiSiteSettings {
  maintenanceMode: boolean;
  maintenanceMessage: string;
  freeSignupTokens: number;
  osintVehicleCost: number;
  referralBonusTokens: number;
  updatedBy?: string;
  updatedAt?: string | null;
}

export interface ApiAppConfig {
  paymentsMode: 'razorpay' | 'sandbox';
  razorpayKeyId: string | null;
  smtpEnabled: boolean;
  discordOAuthEnabled: boolean;
  googleOAuthEnabled: boolean;
  discordWebhookEnabled?: boolean;
  vehicleOsintEnabled?: boolean;
  osintVehicleCost?: number;
  freeSignupTokens?: number;
  referralBonusTokens?: number;
  maintenanceMode?: boolean;
  maintenanceMessage?: string;
}

export interface ApiCoupon {
  id: string;
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  minOrderInr: number;
  maxUses: number;
  usedCount: number;
  active: boolean;
  expiresAt: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiCouponValidation {
  valid: boolean;
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  discountInr: number;
  subtotalInr: number;
  finalTotalInr: number;
}

export interface ApiTicket {
  id: string;
  ticketNumber: string;
  userId: string | null;
  name: string;
  email: string;
  category: 'project_quote' | 'osint_inquiry' | 'support' | 'billing';
  subject: string;
  message: string;
  budgetOrOrder: string;
  status: 'open' | 'replied' | 'closed';
  adminReply: string;
  repliedBy: string | null;
  repliedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ApiReferralSummary {
  referralCode: string;
  referralsCount: number;
  bonusPerReferral: number;
  totalBonusEarned: number;
  referrals: Array<{
    name: string;
    maskedEmail: string;
    joinedAt: string;
  }>;
}

export interface ApiTokenRequest {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  requestedTokens: number;
  contactHandle: string;
  note: string;
  status: 'pending' | 'approved' | 'rejected';
  reminderCount: number;
  lastRemindedAt: string | null;
  adminNote: string;
  grantedTokens: number | null;
  resolvedBy: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ApiVehicleOsintResponse {
  ok: boolean;
  query: string;
  cached: boolean;
  fetchedAt: string;
  latencyMs?: number | null;
  note?: string | null;
  data: unknown;
  tokensCharged?: number;
  remainingTokens?: number;
}

export interface ApiVehicleImageResponse {
  ok: boolean;
  imageUrl: string | null;
  title: string | null;
  pageUrl: string | null;
  source: string | null;
}

export interface ApiAdminOsintHealth {
  ok: boolean;
  status: 'online' | 'degraded' | 'blocked' | 'timeout' | 'offline' | 'unconfigured' | 'invalid_url';
  host: string | null;
  httpStatus: number | null;
  latencyMs: number | null;
  hasJson: boolean;
  hasCarInfo?: boolean;
  checkedAt: string;
  error: string | null;
}

export interface ApiMemberOsintLog {
  id: string;
  query: string;
  vehicleTitle: string | null;
  ownerName: string | null;
  status: 'success' | 'not_found' | 'error';
  tokensCharged: number;
  remainingTokens: number;
  cached: boolean;
  latencyMs: number | null;
  note: string | null;
  createdAt: string;
}

export interface ApiAdminOsintLog extends ApiMemberOsintLog {
  userId: string;
  userName: string;
  userEmail: string;
  httpStatus: number;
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
  storageMode?: 'mongodb' | 'persistent-disk' | 'ephemeral-tmp';
  usersCount: number;
  activeUsersCount?: number;
  suspendedUsersCount?: number;
  totalOrders: number;
  paidOrders: number;
  pendingOrders?: number;
  refundedOrders?: number;
  revenueInr: number;
  totalLicenses?: number;
  activeLicenses?: number;
  revokedLicenses?: number;
  revenueByDay?: Array<{ date: string; revenueInr: number; orders: number }>;
  topProducts?: Array<{ productSlug: string; productName: string; units: number; revenueInr: number }>;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    userName?: string;
    userEmail: string;
    totalInr: number;
    status: string;
    paymentProvider: string;
    itemCount: number;
    createdAt: string;
  }>;
}

export interface ApiAdminUserRow extends ApiUser {
  status: 'active' | 'suspended';
  ordersCount: number;
  paidOrdersCount: number;
  totalSpentInr: number;
  licensesCount: number;
  activeSessionsCount: number;
  lastOrderAt: string | null;
}

export interface ApiAdminOrderRow extends Omit<ApiOrder, 'status'> {
  status: 'pending' | 'paid' | 'refunded' | 'cancelled';
  userName: string;
  notes: string;
}

export interface ApiAdminLicenseRow extends ApiLicense {
  orderId: string;
  orderNumber: string;
  userId: string;
  userName: string;
  userEmail: string;
}

export type NotificationTone = 'promo' | 'info' | 'success' | 'warning' | 'urgent';
export type NotificationDisplayType = 'popup' | 'banner' | 'bell' | 'toast';

export interface ApiNotificationItem {
  id: string;
  title: string;
  message: string;
  tone: NotificationTone;
  displayType: NotificationDisplayType;
  targetScope: 'all' | 'user';
  ctaLabel: string;
  ctaUrl: string;
  expiresAt: string | null;
  isRead: boolean;
  isDismissed: boolean;
  createdAt: string;
}

export interface ApiAdminNotificationRow {
  id: string;
  title: string;
  message: string;
  tone: NotificationTone;
  displayType: NotificationDisplayType;
  targetScope: 'all' | 'user';
  targetUserId: string | null;
  targetUserEmail: string | null;
  targetUserName: string | null;
  ctaLabel: string;
  ctaUrl: string;
  active: boolean;
  expiresAt: string | null;
  readCount: number;
  dismissedCount: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiAuditLog {
  id: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt: string;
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
  coupons: {
    validate: (payload: { code: string; subtotalInr: number }) =>
      request<ApiCouponValidation>('/api/coupons/validate', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  },
  tickets: {
    create: (payload: {
      name: string;
      email: string;
      category: ApiTicket['category'];
      subject: string;
      message: string;
      budgetOrOrder?: string;
    }) =>
      request<{ ticket: ApiTicket }>('/api/tickets', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    mine: () => request<{ tickets: ApiTicket[] }>('/api/tickets/mine'),
  },
  referrals: {
    me: () => request<ApiReferralSummary>('/api/referrals/me'),
  },
  notifications: {
    active: () =>
      request<{ items: ApiNotificationItem[]; unreadCount: number }>('/api/notifications/active'),
    ack: (id: string, action: 'read' | 'dismiss') =>
      request<{ item: ApiNotificationItem }>(`/api/notifications/${encodeURIComponent(id)}/ack`, {
        method: 'POST',
        body: JSON.stringify({ action }),
      }),
    readAll: () => request<{ ok: boolean }>('/api/notifications/read-all', { method: 'POST' }),
  },
  osint: {
    lookupVehicle: (payload: { number: string; acceptedTerms: boolean }) =>
      request<ApiVehicleOsintResponse>('/api/osint/vehicle', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    vehicleImage: (make: string, model: string) => {
      const qs = new URLSearchParams();
      if (make) qs.set('make', make);
      if (model) qs.set('model', model);
      return request<ApiVehicleImageResponse>(`/api/osint/vehicle-image?${qs.toString()}`);
    },
    myLogs: () => request<{ logs: ApiMemberOsintLog[] }>('/api/osint/logs/mine'),
    myTokenRequests: () => request<{ requests: ApiTokenRequest[] }>('/api/osint/token-requests/mine'),
    createTokenRequest: (payload: {
      requestedTokens: number;
      contactHandle?: string;
      note?: string;
    }) =>
      request<{ request: ApiTokenRequest }>('/api/osint/token-requests', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    remindTokenRequest: (id: string) =>
      request<{ request: ApiTokenRequest }>(
        `/api/osint/token-requests/${encodeURIComponent(id)}/remind`,
        { method: 'POST' }
      ),
  },

  auth: {
    session: () =>
      request<{ authenticated: boolean; user: ApiUser | null; stats: ApiAuthStats | null }>(
        '/api/auth/session'
      ),
    me: () => request<{ user: ApiUser; stats: ApiAuthStats }>('/api/auth/me'),
    signup: (payload: { name: string; email: string; password: string; remember?: boolean; ref?: string }) =>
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
        | { mode: 'cart'; currency?: string; couponCode?: string }
        | { mode: 'single'; productSlug: string; planId: string; quantity?: number; currency?: string; couponCode?: string }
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
    bootstrap: () =>
      request<{
        overview: ApiAdminOverview;
        users: ApiAdminUserRow[];
        orders: ApiAdminOrderRow[];
        licenses: ApiAdminLicenseRow[];
        auditLogs: ApiAuditLog[];
        osintLogs?: ApiAdminOsintLog[];
        tokenRequests?: ApiTokenRequest[];
        notifications?: ApiAdminNotificationRow[];
        coupons?: ApiCoupon[];
        tickets?: ApiTicket[];
        siteSettings?: ApiSiteSettings;
      }>('/api/admin/bootstrap'),
    coupons: () => request<{ coupons: ApiCoupon[] }>('/api/admin/coupons'),
    createCoupon: (payload: {
      code: string;
      type: 'percent' | 'fixed';
      value: number;
      minOrderInr?: number;
      maxUses?: number;
      expiresInDays?: number | null;
    }) =>
      request<{ coupon: ApiCoupon }>('/api/admin/coupons', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    updateCoupon: (id: string, payload: { active?: boolean; maxUses?: number; value?: number }) =>
      request<{ coupon: ApiCoupon }>(`/api/admin/coupons/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    deleteCoupon: (id: string) =>
      request<{ ok: boolean }>(`/api/admin/coupons/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      }),
    tickets: () => request<{ tickets: ApiTicket[] }>('/api/admin/tickets'),
    updateTicket: (id: string, payload: { status?: ApiTicket['status']; adminReply?: string }) =>
      request<{ ticket: ApiTicket }>(`/api/admin/tickets/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    settings: () => request<{ settings: ApiSiteSettings }>('/api/admin/settings'),
    updateSettings: (payload: Partial<ApiSiteSettings>) =>
      request<{ settings: ApiSiteSettings }>('/api/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    notifications: () =>
      request<{ notifications: ApiAdminNotificationRow[] }>('/api/admin/notifications'),
    createNotification: (payload: {
      title: string;
      message: string;
      tone: NotificationTone;
      displayType: NotificationDisplayType;
      targetScope: 'all' | 'user';
      targetUserId?: string | null;
      ctaLabel?: string;
      ctaUrl?: string;
      expiresInHours?: number | null;
    }) =>
      request<{ notification: ApiAdminNotificationRow }>('/api/admin/notifications', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    updateNotification: (
      id: string,
      payload: {
        active?: boolean;
        title?: string;
        message?: string;
        tone?: NotificationTone;
        displayType?: NotificationDisplayType;
        ctaLabel?: string;
        ctaUrl?: string;
      }
    ) =>
      request<{ notification: ApiAdminNotificationRow }>(
        `/api/admin/notifications/${encodeURIComponent(id)}`,
        {
          method: 'PATCH',
          body: JSON.stringify(payload),
        }
      ),
    deleteNotification: (id: string) =>
      request<{ ok: boolean }>(`/api/admin/notifications/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      }),
    resolveTokenRequest: (
      id: string,
      payload: { action: 'approve' | 'reject'; grantTokens?: number; adminNote?: string }
    ) =>
      request<{ request: ApiTokenRequest; user: ApiAdminUserRow | null }>(
        `/api/admin/token-requests/${encodeURIComponent(id)}`,
        {
          method: 'PATCH',
          body: JSON.stringify(payload),
        }
      ),
    osintHealth: () => request<ApiAdminOsintHealth>('/api/admin/osint/health'),
    osintLogs: (params?: { q?: string; status?: string }) => {
      const qs = new URLSearchParams();
      if (params?.q) qs.set('q', params.q);
      if (params?.status && params.status !== 'all') qs.set('status', params.status);
      const q = qs.toString();
      return request<{ logs: ApiAdminOsintLog[] }>(`/api/admin/osint/logs${q ? `?${q}` : ''}`);
    },
    overview: () => request<ApiAdminOverview>('/api/admin/overview'),
    users: (params?: { q?: string; role?: string; status?: string }) => {
      const qs = new URLSearchParams();
      if (params?.q) qs.set('q', params.q);
      if (params?.role && params.role !== 'all') qs.set('role', params.role);
      if (params?.status && params.status !== 'all') qs.set('status', params.status);
      const q = qs.toString();
      return request<{ users: ApiAdminUserRow[] }>(`/api/admin/users${q ? `?${q}` : ''}`);
    },
    updateUser: (id: string, payload: { role?: 'user' | 'admin'; status?: 'active' | 'suspended' }) =>
      request<{ user: ApiAdminUserRow }>(`/api/admin/users/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    adjustUserTokens: (id: string, payload: { delta: number; note?: string }) =>
      request<{ user: ApiAdminUserRow }>(`/api/admin/users/${encodeURIComponent(id)}/tokens`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    orders: (params?: { q?: string; status?: string; provider?: string }) => {
      const qs = new URLSearchParams();
      if (params?.q) qs.set('q', params.q);
      if (params?.status && params.status !== 'all') qs.set('status', params.status);
      if (params?.provider && params.provider !== 'all') qs.set('provider', params.provider);
      const q = qs.toString();
      return request<{ orders: ApiAdminOrderRow[] }>(`/api/admin/orders${q ? `?${q}` : ''}`);
    },
    updateOrder: (
      id: string,
      payload: {
        status?: 'pending' | 'paid' | 'refunded' | 'cancelled';
        notes?: string;
        revokeLicenses?: boolean;
      }
    ) =>
      request<{ order: ApiAdminOrderRow }>(`/api/admin/orders/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    licenses: (params?: { q?: string; status?: string }) => {
      const qs = new URLSearchParams();
      if (params?.q) qs.set('q', params.q);
      if (params?.status && params.status !== 'all') qs.set('status', params.status);
      const q = qs.toString();
      return request<{ licenses: ApiAdminLicenseRow[] }>(`/api/admin/licenses${q ? `?${q}` : ''}`);
    },
    updateLicense: (id: string, status: 'active' | 'revoked') =>
      request<{ license: ApiAdminLicenseRow }>(`/api/admin/licenses/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    audit: () => request<{ logs: ApiAuditLog[] }>('/api/admin/audit'),
    exportUrl: (type: 'users' | 'orders' | 'licenses' | 'osint' | 'token-requests') =>
      `/api/admin/export/${type}`,
  },
};
