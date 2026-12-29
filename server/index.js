import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import {
  CONFIG,
  hasDiscordOAuth,
  hasDiscordWebhook,
  hasGoogleOAuth,
  hasRazorpay,
  hasSmtp,
  hasVehicleOsint,
} from './config.js';
import { CATALOG_PRODUCTS, CURRENCY_RATES, resolveCatalogItem } from './catalog.js';
import {
  checkVehicleOsintHealth,
  fetchDiscordCommunity,
  fetchLiveFxRates,
  fetchVehicleModelImage,
  lookupVehicleOsint,
  notifyDiscordOrder,
  notifyDiscordSignup,
  notifyDiscordTokenRequest,
} from './integrations.js';
import { getActiveStorageMode, initDb, mutateDb, readDb, syncDb } from './db.js';
import {
  clearFailedLogins,
  createToken,
  generateLicenseKey,
  generateOrderNumber,
  getLoginLockRemainingMs,
  hashPassword,
  hashToken,
  normalizeTokens,
  randomId,
  recordFailedLogin,
  safeCompare,
  safeUser,
  signSessionToken,
  toCsv,
  verifyPassword,
  verifySessionToken,
} from './security.js';
import { sendOrderReceiptEmail, sendPasswordResetEmail } from './email.js';
import { createRazorpayOrder, verifyRazorpaySignature } from './payments.js';

try {
  await initDb();
} catch (err) {
  console.error('[startup] Deferred DB init after error:', err?.message || err);
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

if ((CONFIG.isProd || CONFIG.isVercel) && !process.env.SESSION_SECRET) {
  console.warn('[security] SESSION_SECRET is not set in production environment.');
}

// Security headers (allowing Google Fonts, WebGL canvas, and Razorpay Checkout)
app.use(
  helmet({
    hsts: { maxAge: 63072000, includeSubDomains: true, preload: true },
    frameguard: { action: 'deny' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", 'https://checkout.razorpay.com'],
        frameSrc: ["'self'", 'https://api.razorpay.com', 'https://checkout.razorpay.com'],
        connectSrc: ["'self'", 'https://api.razorpay.com', 'https://lumberjack.razorpay.com'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        frameAncestors: ["'none'"],
      },
    },
    crossOriginEmbedderPolicy: false,
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
  })
);

// Keep MongoDB state fresh across serverless containers
app.use('/api', async (req, res, next) => {
  if (
    req.path === '/health' ||
    req.path === '/catalog' ||
    req.path === '/rates' ||
    req.path === '/community/discord' ||
    req.path === '/osint/vehicle-image'
  ) {
    return next();
  }
  try {
    await syncDb({
      force:
        req.path.startsWith('/admin') ||
        req.path.startsWith('/osint') ||
        req.path.startsWith('/notifications') ||
        req.path.startsWith('/coupons') ||
        req.path.startsWith('/tickets') ||
        req.path.startsWith('/referrals') ||
        req.path === '/auth/me' ||
        req.path === '/auth/session',
    });
    return next();
  } catch (err) {
    console.error('[db:sync]', err?.message || err);
    return res.status(503).json({ error: 'Database temporarily unavailable. Please retry.' });
  }
});

// Prevent browsers/proxies from caching API responses
app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), interest-cohort=(), payment=(self "https://checkout.razorpay.com")'
  );
  next();
});

app.use(
  cors({
    origin(origin, cb) {
      if (!origin) return cb(null, true);
      if (CONFIG.allowedOrigins.includes(origin) || origin === CONFIG.appBaseUrl) {
        return cb(null, true);
      }
      return cb(null, false);
    },
    credentials: true,
  })
);

// CSRF origin verification for state-changing browser API requests
app.use('/api', (req, res, next) => {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    return next();
  }
  const originHeader = req.get('origin');
  const refererHeader = req.get('referer');
  const requestOrigin = originHeader || (refererHeader ? (() => {
    try {
      return new URL(refererHeader).origin;
    } catch {
      return null;
    }
  })() : null);

  if (!requestOrigin) {
    // Allow non-browser API clients (curl/webhooks) that do not send Origin/Referer
    return next();
  }

  const host = req.get('x-forwarded-host') || req.get('host') || '';
  const proto = req.get('x-forwarded-proto') || req.protocol || 'https';
  const sameOrigin = `${proto}://${host}`;
  if (
    requestOrigin === sameOrigin ||
    requestOrigin === CONFIG.appBaseUrl ||
    CONFIG.allowedOrigins.includes(requestOrigin)
  ) {
    return next();
  }

  return res.status(403).json({ error: 'Cross-site request blocked.', code: 'CSRF_REJECTED' });
});

app.use(express.json({ limit: '50kb' }));
app.use(cookieParser());

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 35,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again shortly.' },
});

const checkoutLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many checkout attempts. Please wait a moment.' },
});

// Session helpers
function extractRawToken(req) {
  const cookieToken = req.cookies?.[CONFIG.sessionCookieName];
  if (typeof cookieToken === 'string' && cookieToken.length > 0) return cookieToken;
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

function getAuthenticatedSession(req) {
  const raw = extractRawToken(req);
  if (!raw) return null;
  const tokenHash = hashToken(raw);
  const db = readDb();

  // 1. Verify HMAC-signed cross-container session token first
  if (raw.startsWith('v1.')) {
    const payload = verifySessionToken(raw);
    if (!payload) return null;

    // Respect explicit server-side revocation when tracked in this instance
    const revokedSet = db.revokedSessionIds || [];
    if (Array.isArray(revokedSet) && revokedSet.includes(payload.sid)) {
      return null;
    }

    const dbUser = db.users.find((u) => u.id === payload.uid);
    if (dbUser) {
      if (dbUser.status === 'suspended') return null;
      return {
        session: { id: payload.sid, userId: dbUser.id, expiresAt: new Date(payload.exp).toISOString() },
        user: dbUser,
        raw,
      };
    }

    // Reconstruct verified user from signed token when hitting a cold serverless container
    const role = payload.email === CONFIG.adminEmail ? 'admin' : payload.role || 'user';
    const hydratedUser = {
      id: payload.uid,
      name: payload.name,
      email: payload.email,
      passwordHash: null,
      salt: null,
      role,
      status: 'active',
      oauthProvider: payload.oauthProvider || null,
      createdAt: payload.createdAt || new Date().toISOString(),
    };
    return {
      session: { id: payload.sid, userId: hydratedUser.id, expiresAt: new Date(payload.exp).toISOString() },
      user: hydratedUser,
      raw,
    };
  }

  // 2. Fallback lookup for legacy opaque session tokens
  const session = db.sessions.find((s) => s.tokenHash === tokenHash);
  if (!session) return null;
  const user = db.users.find((u) => u.id === session.userId);
  if (!user || user.status === 'suspended') return null;
  return { session, user, raw };
}

function appendAudit(db, { actorEmail, action, targetType, targetId, summary }) {
  if (!Array.isArray(db.auditLogs)) db.auditLogs = [];
  db.auditLogs.push({
    id: randomId(),
    actorEmail: actorEmail || 'system',
    action,
    targetType,
    targetId: String(targetId || ''),
    summary: String(summary || '').slice(0, 240),
    createdAt: new Date().toISOString(),
  });
  if (db.auditLogs.length > 500) {
    db.auditLogs = db.auditLogs.slice(-500);
  }
}

function requireAuth(req, res, next) {
  const auth = getAuthenticatedSession(req);
  if (!auth) {
    return res.status(401).json({
      error: 'Authentication required. Please sign in or create an account to continue.',
      code: 'AUTH_REQUIRED',
    });
  }
  req.user = auth.user;
  req.session = auth.session;
  return next();
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required.' });
  }
  return next();
}

async function issueSession(req, res, userId, remember = true) {
  const sessionId = randomId();
  const ttlDays = remember ? CONFIG.sessionRememberTtlDays : CONFIG.sessionTtlDays;
  const expiresAtMs = Date.now() + ttlDays * 24 * 60 * 60 * 1000;
  const expiresAt = new Date(expiresAtMs).toISOString();

  const user = readDb().users.find((u) => u.id === userId);
  if (!user) throw new Error('Cannot issue session for unknown user');

  const signedToken = signSessionToken({ sid: sessionId, user, expiresAtMs });

  await mutateDb((db) => {
    db.sessions.push({
      id: sessionId,
      tokenHash: hashToken(signedToken),
      userId,
      expiresAt,
      createdAt: new Date().toISOString(),
      userAgent: String(req.headers['user-agent'] || '').slice(0, 160),
    });
  });

  res.cookie(CONFIG.sessionCookieName, signedToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: CONFIG.cookieSecure,
    maxAge: ttlDays * 24 * 60 * 60 * 1000,
    path: '/',
  });

  return signedToken;
}

function clearSessionCookie(res) {
  res.clearCookie(CONFIG.sessionCookieName, {
    httpOnly: true,
    sameSite: 'lax',
    secure: CONFIG.cookieSecure,
    path: '/',
  });
}

function enrichCart(rawEntries) {
  const items = [];
  let subtotalInr = 0;
  let totalCount = 0;
  for (const entry of rawEntries || []) {
    const resolved = resolveCatalogItem(entry.productSlug, entry.planId);
    if (!resolved) continue;
    const qty = Math.max(1, Math.min(20, Number.parseInt(entry.quantity, 10) || 1));
    subtotalInr += resolved.plan.priceInr * qty;
    totalCount += qty;
    items.push({
      productSlug: resolved.product.slug,
      productName: resolved.product.name,
      image: resolved.product.image,
      planId: resolved.plan.id,
      planLabel: resolved.plan.label,
      unitPriceInr: resolved.plan.priceInr,
      quantity: qty,
    });
  }
  return { items, subtotalInr, totalCount };
}

function createLicensesForItems(items) {
  const issuedAt = new Date().toISOString();
  const licenses = [];
  for (const item of items) {
    for (let i = 0; i < item.quantity; i += 1) {
      const expiresAt =
        item.durationDays === null
          ? null
          : new Date(Date.now() + item.durationDays * 24 * 60 * 60 * 1000).toISOString();
      licenses.push({
        id: randomId(),
        key: generateLicenseKey('AX'),
        productSlug: item.productSlug,
        productName: item.productName,
        planId: item.planId,
        planLabel: item.planLabel,
        issuedAt,
        expiresAt,
        status: 'active',
      });
    }
  }
  return licenses;
}

// Validation schemas
const signupSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Enter a valid email address').max(140),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  remember: z.boolean().optional().default(true),
  ref: z.string().trim().max(24).optional().default(''),
});

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').max(140),
  password: z.string().min(1, 'Password is required').max(128),
  remember: z.boolean().optional().default(true),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128),
});

const forgotSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').max(140),
});

const resetSchema = z.object({
  token: z.string().trim().min(16).max(200),
  newPassword: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

const cartItemSchema = z.object({
  productSlug: z.string().trim().min(1).max(80),
  planId: z.string().trim().min(1).max(40),
  quantity: z.number().int().min(1).max(20).optional().default(1),
});

const checkoutSchema = z.discriminatedUnion('mode', [
  z.object({
    mode: z.literal('cart'),
    currency: z.string().trim().max(10).optional().default('INR'),
    couponCode: z.string().trim().max(32).optional().default(''),
  }),
  z.object({
    mode: z.literal('single'),
    productSlug: z.string().trim().min(1).max(80),
    planId: z.string().trim().min(1).max(40),
    quantity: z.number().int().min(1).max(20).optional().default(1),
    currency: z.string().trim().max(10).optional().default('INR'),
    couponCode: z.string().trim().max(32).optional().default(''),
  }),
]);

const verifySchema = z.object({
  orderId: z.string().trim().min(1).max(120),
  razorpayOrderId: z.string().trim().min(1).max(120),
  razorpayPaymentId: z.string().trim().min(1).max(120),
  razorpaySignature: z.string().trim().min(1).max(256),
});

// ========================
// PUBLIC API
// ========================
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, status: 'healthy' });
});

const OSINT_VEHICLE_COST = 10;
const SIGNUP_FREE_OSINT_TOKENS = 10;
const TOKEN_REMIND_COOLDOWN_MS = 5 * 60 * 1000;

function getLiveSettings(db) {
  const s = db?.siteSettings || {};
  return {
    maintenanceMode: Boolean(s.maintenanceMode),
    maintenanceMessage:
      typeof s.maintenanceMessage === 'string' && s.maintenanceMessage.trim()
        ? s.maintenanceMessage.trim()
        : 'We are deploying a scheduled upgrade. Back online shortly.',
    freeSignupTokens: Number.isInteger(s.freeSignupTokens) && s.freeSignupTokens >= 0
      ? s.freeSignupTokens
      : SIGNUP_FREE_OSINT_TOKENS,
    osintVehicleCost: Number.isInteger(s.osintVehicleCost) && s.osintVehicleCost >= 1
      ? s.osintVehicleCost
      : OSINT_VEHICLE_COST,
    referralBonusTokens: Number.isInteger(s.referralBonusTokens) && s.referralBonusTokens >= 0
      ? s.referralBonusTokens
      : 10,
    updatedBy: s.updatedBy || 'system',
    updatedAt: s.updatedAt || null,
  };
}

function generateReferralCode(users) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const existing = new Set((users || []).map((u) => u.referralCode).filter(Boolean));
  for (let attempt = 0; attempt < 25; attempt += 1) {
    let suffix = '';
    for (let i = 0; i < 5; i += 1) {
      suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    const candidate = `AX-${suffix}`;
    if (!existing.has(candidate)) return candidate;
  }
  return `AX-${randomId().slice(0, 6).toUpperCase()}`;
}

function maskEmailAddress(email) {
  const [local = '', domain = ''] = String(email || '').split('@');
  if (!domain) return '***';
  const vis = local.slice(0, Math.min(2, local.length));
  return `${vis}${'*'.repeat(Math.max(2, Math.min(5, local.length - vis.length)))}@${domain}`;
}

function evaluateCoupon(db, rawCode, subtotalInr) {
  const code = String(rawCode || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (!code) return { ok: false, error: 'Enter a promo code.', status: 400 };
  const coupon = (db.coupons || []).find((c) => c.code === code);
  if (!coupon) return { ok: false, error: 'Promo code not found.', status: 404 };
  if (!coupon.active) return { ok: false, error: 'This promo code is currently paused.', status: 400 };
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() <= Date.now()) {
    return { ok: false, error: 'This promo code has expired.', status: 400 };
  }
  if (coupon.maxUses > 0 && (coupon.usedCount || 0) >= coupon.maxUses) {
    return { ok: false, error: 'This promo code has reached its redemption limit.', status: 400 };
  }
  const minInr = Number(coupon.minOrderInr) || 0;
  if (subtotalInr < minInr) {
    return {
      ok: false,
      error: `Minimum order of ₹${minInr.toLocaleString('en-IN')} required for ${code}.`,
      status: 400,
    };
  }
  const rawDiscount =
    coupon.type === 'percent'
      ? Math.round((subtotalInr * Math.min(95, Math.max(1, coupon.value))) / 100)
      : Math.round(Math.max(1, coupon.value));
  // Keep at least ₹1 payable server-side
  const discountInr = Math.min(Math.max(0, subtotalInr - 1), Math.max(0, rawDiscount));
  return {
    ok: true,
    coupon,
    code: coupon.code,
    type: coupon.type,
    value: coupon.value,
    discountInr,
    subtotalInr,
    finalTotalInr: Math.max(1, subtotalInr - discountInr),
  };
}

app.get('/api/config', (_req, res) => {
  const settings = getLiveSettings(readDb());
  res.json({
    paymentsMode: hasRazorpay() ? 'razorpay' : 'sandbox',
    razorpayKeyId: hasRazorpay() ? CONFIG.razorpayKeyId : null,
    smtpEnabled: hasSmtp(),
    discordOAuthEnabled: hasDiscordOAuth(),
    googleOAuthEnabled: hasGoogleOAuth(),
    discordWebhookEnabled: hasDiscordWebhook(),
    vehicleOsintEnabled: hasVehicleOsint(),
    osintVehicleCost: settings.osintVehicleCost,
    freeSignupTokens: settings.freeSignupTokens,
    referralBonusTokens: settings.referralBonusTokens,
    maintenanceMode: settings.maintenanceMode,
    maintenanceMessage: settings.maintenanceMessage,
    storageMode: getActiveStorageMode(),
  });
});

// ========================
// OSINT API (Authenticated + Token-Gated + Rate-Limited Proxy)
// ========================
const osintVehicleSchema = z.object({
  number: z
    .string()
    .trim()
    .min(5, 'Enter a valid vehicle registration number.')
    .max(20, 'Registration number is too long.'),
  acceptedTerms: z.literal(true, {
    errorMap: () => ({ message: 'Please confirm acceptance of the OSINT Terms & AUP.' }),
  }),
});

const osintLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 12,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many lookups. Please wait a minute before trying again.' },
});

function maskPlate(plate) {
  const s = String(plate || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (s.length <= 4) return '****';
  return `${s.slice(0, 4)}${'*'.repeat(Math.max(2, s.length - 6))}${s.slice(-2)}`;
}

// Public cached reference photo lookup via Wikipedia/Wikimedia Commons (free, keyless)
app.get('/api/osint/vehicle-image', osintLimiter, async (req, res) => {
  const make = String(req.query.make || '').trim().slice(0, 40);
  const model = String(req.query.model || '').trim().slice(0, 50);
  if (!make && !model) {
    return res.status(400).json({ ok: false, imageUrl: null });
  }
  const data = await fetchVehicleModelImage(make, model);
  if (data.ok) {
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');
  }
  return res.json(data);
});

app.post('/api/osint/vehicle', osintLimiter, requireAuth, async (req, res) => {
  const parsed = osintVehicleSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid lookup request.',
      code: 'VALIDATION_ERROR',
    });
  }

  // Never charge tokens while upstream credentials are not configured
  if (!hasVehicleOsint()) {
    return res.status(503).json({
      error: 'Vehicle lookup service is awaiting server configuration.',
      code: 'OSINT_NOT_CONFIGURED',
    });
  }

  // Check current live balance BEFORE calling upstream API
  const liveDbForCost = readDb();
  const osintCost = getLiveSettings(liveDbForCost).osintVehicleCost;
  const liveUser = liveDbForCost.users.find((u) => u.id === req.user.id);
  const currentBalance = normalizeTokens(liveUser?.osintTokens);
  if (currentBalance < osintCost) {
    return res.status(402).json({
      error: `Insufficient OSINT tokens. Each lookup costs ${osintCost} tokens (your balance: ${currentBalance}). Contact an admin to receive tokens.`,
      code: 'INSUFFICIENT_TOKENS',
      requiredTokens: osintCost,
      remainingTokens: currentBalance,
    });
  }

  const result = await lookupVehicleOsint(parsed.data.number);
  const normalizedQuery = parsed.data.number.toUpperCase().replace(/[^A-Z0-9]/g, '');

  if (!result.ok) {
    await mutateDb((db) => {
      if (!Array.isArray(db.osintLogs)) db.osintLogs = [];
      db.osintLogs.push({
        id: randomId(),
        userId: req.user.id,
        userName: req.user.name,
        userEmail: req.user.email,
        query: normalizedQuery,
        vehicleTitle: null,
        ownerName: null,
        status: result.status === 404 ? 'not_found' : 'error',
        httpStatus: result.status || 502,
        tokensCharged: 0,
        remainingTokens: currentBalance,
        cached: false,
        latencyMs: result.latencyMs ?? null,
        note: result.error || null,
        createdAt: new Date().toISOString(),
      });
    });
    return res.status(result.status || 502).json({
      error: result.error,
      code: result.code,
    });
  }

  // Extract concise summary for admin audit logs
  const carInfo = result.data?.data?.car_info;
  const vd = carInfo?.vehicleDetails || {};
  const cd = carInfo?.customerDetails || {};
  const vehicleTitle = [vd.make, vd.model].filter(Boolean).join(' ').trim() || null;
  const ownerName = typeof cd.fullName === 'string' && cd.fullName.trim() ? cd.fullName.trim() : null;
  const upstreamNote =
    typeof result.data?.data?.message === 'string' && result.data.data.success === false
      ? result.data.data.message
      : null;

  // Atomically deduct dynamic cost ONLY after a successful lookup result
  const chargeOutcome = await mutateDb((db) => {
    const cost = getLiveSettings(db).osintVehicleCost;
    const target = db.users.find((u) => u.id === req.user.id);
    if (!target) return { ok: false, remainingTokens: 0, cost };
    const latestBalance = normalizeTokens(target.osintTokens);
    if (latestBalance < cost) {
      return { ok: false, remainingTokens: latestBalance, cost };
    }
    const remainingTokens = latestBalance - cost;
    target.osintTokens = remainingTokens;
    if (!Array.isArray(db.osintLogs)) db.osintLogs = [];
    db.osintLogs.push({
      id: randomId(),
      userId: target.id,
      userName: target.name,
      userEmail: target.email,
      query: result.query,
      vehicleTitle,
      ownerName,
      status: 'success',
      httpStatus: 200,
      tokensCharged: cost,
      remainingTokens,
      cached: Boolean(result.cached),
      latencyMs: result.latencyMs ?? null,
      note: upstreamNote,
      createdAt: new Date().toISOString(),
    });
    appendAudit(db, {
      actorEmail: target.email,
      action: 'osint.vehicle.lookup',
      targetType: 'osint',
      targetId: maskPlate(result.query),
      summary: `Vehicle OSINT lookup (${maskPlate(result.query)}) · -${cost} tokens (bal: ${remainingTokens})`,
    });
    return { ok: true, remainingTokens, cost };
  });

  if (!chargeOutcome.ok) {
    return res.status(402).json({
      error: `Insufficient OSINT tokens. Each lookup costs ${chargeOutcome.cost} tokens (your balance: ${chargeOutcome.remainingTokens}).`,
      code: 'INSUFFICIENT_TOKENS',
      requiredTokens: chargeOutcome.cost,
      remainingTokens: chargeOutcome.remainingTokens,
    });
  }

  return res.json({
    ok: true,
    query: result.query,
    cached: result.cached,
    fetchedAt: result.fetchedAt,
    latencyMs: result.latencyMs ?? null,
    note: upstreamNote,
    data: result.data,
    tokensCharged: chargeOutcome.cost,
    remainingTokens: chargeOutcome.remainingTokens,
  });
});

// ========================
// OSINT TOKEN REQUESTS & ADMIN REMINDERS
// ========================
const tokenRequestCreateSchema = z.object({
  requestedTokens: z
    .number()
    .int('Token pack must be a whole number.')
    .min(10, 'Minimum request is 10 tokens.')
    .max(50000, 'Maximum single request is 50,000 tokens.'),
  contactHandle: z.string().trim().max(120).optional().default(''),
  note: z.string().trim().max(400).optional().default(''),
});

const tokenRequestLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please wait a minute and try again.' },
});

app.get('/api/osint/logs/mine', requireAuth, (req, res) => {
  const logs = [...(readDb().osintLogs || [])]
    .filter((l) => l.userId === req.user.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 50)
    .map((l) => ({
      id: l.id,
      query: l.query,
      vehicleTitle: l.vehicleTitle || null,
      ownerName: l.ownerName || null,
      status: l.status,
      tokensCharged: l.tokensCharged || 0,
      remainingTokens: l.remainingTokens ?? 0,
      cached: Boolean(l.cached),
      latencyMs: l.latencyMs ?? null,
      note: l.note || null,
      createdAt: l.createdAt,
    }));
  return res.json({ logs });
});

app.get('/api/osint/token-requests/mine', requireAuth, (req, res) => {
  const requests = [...(readDb().tokenRequests || [])]
    .filter((r) => r.userId === req.user.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 15);
  return res.json({ requests });
});

app.post('/api/osint/token-requests', tokenRequestLimiter, requireAuth, async (req, res) => {
  const parsed = tokenRequestCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid token request.',
    });
  }

  const outcome = await mutateDb((db) => {
    if (!Array.isArray(db.tokenRequests)) db.tokenRequests = [];
    const existingPending = db.tokenRequests.find(
      (r) => r.userId === req.user.id && r.status === 'pending'
    );
    if (existingPending) {
      return { conflict: existingPending };
    }
    const now = new Date().toISOString();
    const record = {
      id: randomId(),
      userId: req.user.id,
      userName: req.user.name,
      userEmail: req.user.email,
      requestedTokens: parsed.data.requestedTokens,
      contactHandle: parsed.data.contactHandle || '',
      note: parsed.data.note || '',
      status: 'pending',
      reminderCount: 0,
      lastRemindedAt: null,
      adminNote: '',
      grantedTokens: null,
      resolvedBy: null,
      resolvedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    db.tokenRequests.push(record);
    appendAudit(db, {
      actorEmail: req.user.email,
      action: 'osint.token_request.created',
      targetType: 'token_request',
      targetId: record.id,
      summary: `${req.user.email} requested ${record.requestedTokens} OSINT tokens`,
    });
    return { record };
  });

  if (outcome.conflict) {
    return res.status(409).json({
      error: 'You already have a pending token request. You can send a reminder to the admin instead.',
      code: 'REQUEST_PENDING',
      request: outcome.conflict,
    });
  }

  notifyDiscordTokenRequest({ request: outcome.record, user: req.user, isReminder: false });
  return res.status(201).json({ request: outcome.record });
});

app.post('/api/osint/token-requests/:id/remind', tokenRequestLimiter, requireAuth, async (req, res) => {
  const targetId = req.params.id;
  const nowMs = Date.now();

  const outcome = await mutateDb((db) => {
    if (!Array.isArray(db.tokenRequests)) db.tokenRequests = [];
    const rec = db.tokenRequests.find((r) => r.id === targetId && r.userId === req.user.id);
    if (!rec) return { error: 'Token request not found.', status: 404 };
    if (rec.status !== 'pending') {
      return { error: 'Only pending requests can send reminders.', status: 400 };
    }
    const lastTs = rec.lastRemindedAt
      ? new Date(rec.lastRemindedAt).getTime()
      : new Date(rec.createdAt).getTime();
    const waitMs = lastTs + TOKEN_REMIND_COOLDOWN_MS - nowMs;
    if (waitMs > 0) {
      const waitMin = Math.max(1, Math.ceil(waitMs / 60000));
      return {
        error: `Reminder sent recently. Please wait ${waitMin} minute${waitMin === 1 ? '' : 's'} before reminding again.`,
        status: 429,
        retryAfterMs: waitMs,
      };
    }

    rec.reminderCount = (rec.reminderCount || 0) + 1;
    rec.lastRemindedAt = new Date(nowMs).toISOString();
    rec.updatedAt = rec.lastRemindedAt;
    appendAudit(db, {
      actorEmail: req.user.email,
      action: 'osint.token_request.reminded',
      targetType: 'token_request',
      targetId: rec.id,
      summary: `${req.user.email} reminded admin about ${rec.requestedTokens} token request (#${rec.reminderCount})`,
    });
    return { record: rec };
  });

  if (outcome.error) {
    return res.status(outcome.status || 400).json({
      error: outcome.error,
      retryAfterMs: outcome.retryAfterMs,
    });
  }

  notifyDiscordTokenRequest({ request: outcome.record, user: req.user, isReminder: true });
  return res.json({ request: outcome.record });
});

app.get('/api/community/discord', async (_req, res) => {
  const data = await fetchDiscordCommunity();
  res.setHeader('Cache-Control', 'public, max-age=120, s-maxage=300');
  res.json(data);
});

app.get('/api/rates', async (_req, res) => {
  const data = await fetchLiveFxRates();
  res.setHeader('Cache-Control', 'public, max-age=600, s-maxage=3600');
  res.json(data);
});

app.get('/api/catalog', (_req, res) => {
  res.json({ products: CATALOG_PRODUCTS, currencies: CURRENCY_RATES });
});

// ========================
// AUTH API
// ========================
app.post('/api/auth/signup', authLimiter, async (req, res) => {
  const parsed = signupSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid signup data.' });
  }

  const email = parsed.data.email.toLowerCase();
  const existing = readDb().users.find((u) => u.email === email);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists. Try signing in.' });
  }

  const { salt, passwordHash } = hashPassword(parsed.data.password);
  const incomingRef = String(parsed.data.ref || '').trim().toUpperCase();
  const createdOutcome = await mutateDb((db) => {
    const settings = getLiveSettings(db);
    const referrer = incomingRef
      ? db.users.find((u) => u.referralCode && u.referralCode.toUpperCase() === incomingRef)
      : null;
    const bonus = referrer ? settings.referralBonusTokens : 0;
    const startingTokens = settings.freeSignupTokens + bonus;
    const nowIso = new Date().toISOString();

    const newUser = {
      id: randomId(),
      name: parsed.data.name,
      email,
      passwordHash,
      salt,
      role: email === CONFIG.adminEmail ? 'admin' : 'user',
      status: 'active',
      osintTokens: startingTokens,
      referralCode: generateReferralCode(db.users),
      referredBy: referrer ? referrer.id : null,
      referralsCount: 0,
      oauthProvider: null,
      oauthId: null,
      createdAt: nowIso,
    };

    db.users.push(newUser);
    if (!db.carts[newUser.id]) db.carts[newUser.id] = [];

    if (referrer && bonus > 0) {
      referrer.osintTokens = normalizeTokens(referrer.osintTokens) + bonus;
      referrer.referralsCount = (referrer.referralsCount || 0) + 1;
      if (!Array.isArray(db.notifications)) db.notifications = [];
      db.notifications.push({
        id: randomId(),
        title: `Referral Bonus: +${bonus} OSINT Tokens`,
        message: `${newUser.name} joined using your invite link. You earned +${bonus} tokens (balance: ${referrer.osintTokens}).`,
        tone: 'success',
        displayType: 'bell',
        targetScope: 'user',
        targetUserId: referrer.id,
        targetUserEmail: referrer.email,
        targetUserName: referrer.name,
        ctaLabel: 'View Referrals',
        ctaUrl: '/dashboard',
        active: true,
        expiresAt: null,
        readBy: [],
        dismissedBy: [],
        createdBy: 'system',
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    }

    appendAudit(db, {
      actorEmail: newUser.email,
      action: 'user.signup',
      targetType: 'user',
      targetId: newUser.id,
      summary: referrer
        ? `New account created (${newUser.name}) via referral ${referrer.referralCode} · +${startingTokens} tokens`
        : `New account created (${newUser.name}) · +${startingTokens} free OSINT tokens`,
    });

    return { user: newUser };
  });
  const user = createdOutcome.user;

  await issueSession(req, res, user.id, parsed.data.remember);
  notifyDiscordSignup(user);
  return res.status(201).json({ user: safeUser(user) });
});

app.post('/api/auth/login', authLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid login data.' });
  }

  const email = parsed.data.email.toLowerCase();
  const lockMs = getLoginLockRemainingMs(email);
  if (lockMs > 0) {
    const waitSec = Math.ceil(lockMs / 1000);
    return res.status(429).json({
      error: `Too many failed attempts. Try again in ${waitSec}s.`,
      code: 'ACCOUNT_LOCKED',
    });
  }

  const user = readDb().users.find((u) => u.email === email);
  if (!user || !user.passwordHash || !verifyPassword(parsed.data.password, user.salt, user.passwordHash)) {
    recordFailedLogin(email);
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  if (user.status === 'suspended') {
    return res.status(403).json({
      error: 'This account has been suspended. Contact support for assistance.',
      code: 'ACCOUNT_SUSPENDED',
    });
  }

  clearFailedLogins(email);
  await issueSession(req, res, user.id, parsed.data.remember);
  return res.json({ user: safeUser(user) });
});

app.post('/api/auth/logout', async (req, res) => {
  const auth = getAuthenticatedSession(req);
  if (auth) {
    await mutateDb((db) => {
      db.sessions = db.sessions.filter((s) => s.id !== auth.session.id);
      if (!Array.isArray(db.revokedSessionIds)) db.revokedSessionIds = [];
      db.revokedSessionIds.push(auth.session.id);
      if (db.revokedSessionIds.length > 500) {
        db.revokedSessionIds = db.revokedSessionIds.slice(-500);
      }
    });
  }
  clearSessionCookie(res);
  return res.json({ ok: true });
});

function buildAuthPayload(user) {
  const db = readDb();
  const userOrders = db.orders.filter((o) => o.userId === user.id);
  const activeLicenses = userOrders
    .filter((o) => o.status === 'paid')
    .reduce((sum, o) => sum + (o.licenses?.length || 0), 0);
  const cart = enrichCart(db.carts[user.id] || []);

  return {
    user: safeUser(user),
    stats: {
      ordersCount: userOrders.length,
      paidOrdersCount: userOrders.filter((o) => o.status === 'paid').length,
      activeLicenses,
      cartCount: cart.totalCount,
    },
  };
}

// Quiet guest-safe session check (returns 200 instead of 401 when unauthenticated)
app.get('/api/auth/session', (req, res) => {
  const auth = getAuthenticatedSession(req);
  if (!auth) {
    return res.json({ authenticated: false, user: null, stats: null });
  }
  return res.json({ authenticated: true, ...buildAuthPayload(auth.user) });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  return res.json(buildAuthPayload(req.user));
});

app.post('/api/auth/change-password', authLimiter, requireAuth, async (req, res) => {
  const parsed = changePasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid password payload.' });
  }

  if (req.user.passwordHash && !verifyPassword(parsed.data.currentPassword, req.user.salt, req.user.passwordHash)) {
    return res.status(401).json({ error: 'Current password is incorrect.' });
  }

  const { salt, passwordHash } = hashPassword(parsed.data.newPassword);
  await mutateDb((db) => {
    const target = db.users.find((u) => u.id === req.user.id);
    if (target) {
      target.salt = salt;
      target.passwordHash = passwordHash;
    }
    // Revoke other active sessions while keeping current session alive
    db.sessions = db.sessions.filter((s) => s.userId !== req.user.id || s.id === req.session.id);
  });

  return res.json({ ok: true, message: 'Password updated successfully.' });
});

app.post('/api/auth/forgot-password', authLimiter, async (req, res) => {
  const parsed = forgotSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid email address.' });
  }

  const email = parsed.data.email.toLowerCase();
  const user = readDb().users.find((u) => u.email === email);

  // Always respond neutrally to avoid leaking account existence
  let devResetUrl = null;
  if (user) {
    const rawToken = createToken();
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    await mutateDb((db) => {
      db.passwordResets.push({
        id: randomId(),
        tokenHash: hashToken(rawToken),
        userId: user.id,
        expiresAt,
        usedAt: null,
        createdAt: new Date().toISOString(),
      });
    });

    const resetUrl = `${CONFIG.appBaseUrl}/signin?reset=${rawToken}`;
    const result = await sendPasswordResetEmail({ to: user.email, name: user.name, resetUrl });
    if (!result.sent && !CONFIG.isProd && !CONFIG.isVercel) {
      devResetUrl = `/signin?reset=${rawToken}`;
    }
  }

  return res.json({
    ok: true,
    message: 'If an account matches that email, a reset link has been issued.',
    ...(devResetUrl ? { devResetUrl } : {}),
  });
});

app.post('/api/auth/reset-password', authLimiter, async (req, res) => {
  const parsed = resetSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid reset request.' });
  }

  const tokenHash = hashToken(parsed.data.token);
  const db = readDb();
  const record = db.passwordResets.find((r) => r.tokenHash === tokenHash && !r.usedAt);
  if (!record || new Date(record.expiresAt).getTime() <= Date.now()) {
    return res.status(400).json({ error: 'Reset link is invalid or expired.' });
  }

  const { salt, passwordHash } = hashPassword(parsed.data.newPassword);
  await mutateDb((s) => {
    const target = s.users.find((u) => u.id === record.userId);
    if (target) {
      target.salt = salt;
      target.passwordHash = passwordHash;
    }
    const r = s.passwordResets.find((item) => item.id === record.id);
    if (r) r.usedAt = new Date().toISOString();
    s.sessions = s.sessions.filter((sess) => sess.userId !== record.userId);
  });

  return res.json({ ok: true, message: 'Password reset complete. You can now sign in.' });
});

// ========================
// OPTIONAL OAUTH (DISCORD & GOOGLE)
// ========================
function setOauthStateCookie(res, provider, state) {
  res.cookie(CONFIG.oauthStateCookieName, `${provider}:${state}`, {
    httpOnly: true,
    sameSite: 'lax',
    secure: CONFIG.cookieSecure,
    maxAge: 10 * 60 * 1000,
    path: '/',
  });
}

function verifyOauthStateCookie(req, res, provider, queryState) {
  const saved = req.cookies?.[CONFIG.oauthStateCookieName];
  res.clearCookie(CONFIG.oauthStateCookieName, {
    httpOnly: true,
    sameSite: 'lax',
    secure: CONFIG.cookieSecure,
    path: '/',
  });
  if (!saved || !queryState) return false;
  return safeCompare(saved, `${provider}:${String(queryState)}`);
}

async function upsertOauthUser({ provider, providerId, email, name }) {
  const normalizedEmail = email.toLowerCase();
  return mutateDb((db) => {
    let user = db.users.find(
      (u) => (u.oauthProvider === provider && u.oauthId === providerId) || u.email === normalizedEmail
    );
    if (!user) {
      const settings = getLiveSettings(db);
      const startTokens = settings.freeSignupTokens;
      user = {
        id: randomId(),
        name: name || normalizedEmail.split('@')[0],
        email: normalizedEmail,
        passwordHash: null,
        salt: null,
        role: normalizedEmail === CONFIG.adminEmail ? 'admin' : 'user',
        status: 'active',
        osintTokens: startTokens,
        referralCode: generateReferralCode(db.users),
        referredBy: null,
        referralsCount: 0,
        oauthProvider: provider,
        oauthId: providerId,
        createdAt: new Date().toISOString(),
      };
      db.users.push(user);
      if (!db.carts[user.id]) db.carts[user.id] = [];
      appendAudit(db, {
        actorEmail: user.email,
        action: 'user.signup',
        targetType: 'user',
        targetId: user.id,
        summary: `New ${provider} account created (${user.name}) · +${startTokens} free OSINT tokens`,
      });
    } else if (!user.oauthProvider) {
      user.oauthProvider = provider;
      user.oauthId = providerId;
    }
    return user;
  });
}

app.get('/api/auth/discord', (_req, res) => {
  if (!hasDiscordOAuth()) {
    return res.redirect('/signin?error=discord_not_configured');
  }
  const state = createToken().slice(0, 32);
  setOauthStateCookie(res, 'discord', state);
  const redirectUri = `${CONFIG.appBaseUrl}/api/auth/discord/callback`;
  const url = new URL('https://discord.com/api/oauth2/authorize');
  url.searchParams.set('client_id', CONFIG.oauth.discordClientId);
  url.searchParams.set('redirect_uri', redirectUri);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', 'identify email');
  url.searchParams.set('state', state);
  return res.redirect(url.toString());
});

app.get('/api/auth/discord/callback', async (req, res) => {
  try {
    const { code, state } = req.query;
    if (!hasDiscordOAuth() || !code || !verifyOauthStateCookie(req, res, 'discord', state)) {
      return res.redirect('/signin?error=oauth_state_invalid');
    }
    const redirectUri = `${CONFIG.appBaseUrl}/api/auth/discord/callback`;

    const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: CONFIG.oauth.discordClientId,
        client_secret: CONFIG.oauth.discordClientSecret,
        grant_type: 'authorization_code',
        code: String(code),
        redirect_uri: redirectUri,
      }),
    });
    if (!tokenRes.ok) return res.redirect('/signin?error=discord_token_failed');
    const tokenData = await tokenRes.json();

    const userRes = await fetch('https://discord.com/api/users/@me', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    if (!userRes.ok) return res.redirect('/signin?error=discord_profile_failed');
    const profile = await userRes.json();
    if (!profile.email) return res.redirect('/signin?error=discord_email_missing');

    const user = await upsertOauthUser({
      provider: 'discord',
      providerId: String(profile.id),
      email: profile.email,
      name: profile.global_name || profile.username,
    });
    await issueSession(req, res, user.id, true);
    return res.redirect('/dashboard');
  } catch (err) {
    console.error('[oauth:discord]', err);
    return res.redirect('/signin?error=oauth_failed');
  }
});

app.get('/api/auth/google', (_req, res) => {
  if (!hasGoogleOAuth()) {
    return res.redirect('/signin?error=google_not_configured');
  }
  const state = createToken().slice(0, 32);
  setOauthStateCookie(res, 'google', state);
  const redirectUri = `${CONFIG.appBaseUrl}/api/auth/google/callback`;
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.searchParams.set('client_id', CONFIG.oauth.googleClientId);
  url.searchParams.set('redirect_uri', redirectUri);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', 'openid email profile');
  url.searchParams.set('state', state);
  return res.redirect(url.toString());
});

app.get('/api/auth/google/callback', async (req, res) => {
  try {
    const { code, state } = req.query;
    if (!hasGoogleOAuth() || !code || !verifyOauthStateCookie(req, res, 'google', state)) {
      return res.redirect('/signin?error=oauth_state_invalid');
    }
    const redirectUri = `${CONFIG.appBaseUrl}/api/auth/google/callback`;

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: CONFIG.oauth.googleClientId,
        client_secret: CONFIG.oauth.googleClientSecret,
        code: String(code),
        grant_type: 'authorization_code',
        redirect_uri: redirectUri,
      }),
    });
    if (!tokenRes.ok) return res.redirect('/signin?error=google_token_failed');
    const tokenData = await tokenRes.json();

    const userRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    if (!userRes.ok) return res.redirect('/signin?error=google_profile_failed');
    const profile = await userRes.json();
    if (!profile.email) return res.redirect('/signin?error=google_email_missing');

    const user = await upsertOauthUser({
      provider: 'google',
      providerId: String(profile.sub),
      email: profile.email,
      name: profile.name || profile.given_name,
    });
    await issueSession(req, res, user.id, true);
    return res.redirect('/dashboard');
  } catch (err) {
    console.error('[oauth:google]', err);
    return res.redirect('/signin?error=oauth_failed');
  }
});

// ========================
// CART API (AUTH REQUIRED)
// ========================
app.get('/api/cart', requireAuth, (req, res) => {
  const db = readDb();
  return res.json(enrichCart(db.carts[req.user.id] || []));
});

app.post('/api/cart/items', requireAuth, async (req, res) => {
  const parsed = cartItemSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid cart item.' });
  }
  const resolved = resolveCatalogItem(parsed.data.productSlug, parsed.data.planId);
  if (!resolved) {
    return res.status(404).json({ error: 'Selected product or plan does not exist.' });
  }

  const cart = await mutateDb((db) => {
    const list = db.carts[req.user.id] || [];
    const idx = list.findIndex(
      (i) => i.productSlug === parsed.data.productSlug && i.planId === parsed.data.planId
    );
    if (idx >= 0) {
      list[idx].quantity = Math.min(20, list[idx].quantity + parsed.data.quantity);
    } else {
      list.push({
        productSlug: parsed.data.productSlug,
        planId: parsed.data.planId,
        quantity: parsed.data.quantity,
      });
    }
    db.carts[req.user.id] = list;
    return enrichCart(list);
  });

  return res.json(cart);
});

app.post('/api/cart/merge', requireAuth, async (req, res) => {
  const itemsSchema = z.object({
    items: z.array(cartItemSchema).max(30),
  });
  const parsed = itemsSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid cart merge payload.' });
  }

  const cart = await mutateDb((db) => {
    const list = db.carts[req.user.id] || [];
    for (const incoming of parsed.data.items) {
      if (!resolveCatalogItem(incoming.productSlug, incoming.planId)) continue;
      const idx = list.findIndex(
        (i) => i.productSlug === incoming.productSlug && i.planId === incoming.planId
      );
      if (idx >= 0) {
        list[idx].quantity = Math.min(20, Math.max(list[idx].quantity, incoming.quantity));
      } else {
        list.push({
          productSlug: incoming.productSlug,
          planId: incoming.planId,
          quantity: incoming.quantity,
        });
      }
    }
    db.carts[req.user.id] = list;
    return enrichCart(list);
  });

  return res.json(cart);
});

app.delete('/api/cart/items', requireAuth, async (req, res) => {
  const productSlug = String(req.body?.productSlug || req.query?.productSlug || '').trim();
  const planId = String(req.body?.planId || req.query?.planId || '').trim();
  if (!productSlug || !planId) {
    return res.status(400).json({ error: 'productSlug and planId are required.' });
  }

  const cart = await mutateDb((db) => {
    const list = (db.carts[req.user.id] || []).filter(
      (i) => !(i.productSlug === productSlug && i.planId === planId)
    );
    db.carts[req.user.id] = list;
    return enrichCart(list);
  });

  return res.json(cart);
});

app.delete('/api/cart', requireAuth, async (req, res) => {
  await mutateDb((db) => {
    db.carts[req.user.id] = [];
  });
  return res.json({ items: [], subtotalInr: 0, totalCount: 0 });
});

// ========================
// ORDERS & LICENSES API (STRICTLY AUTHENTICATED!)
// ========================
app.get('/api/orders', requireAuth, (req, res) => {
  const db = readDb();
  const orders = db.orders
    .filter((o) => o.userId === req.user.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return res.json({ orders });
});

app.get('/api/orders/:id', requireAuth, (req, res) => {
  const order = readDb().orders.find((o) => o.id === req.params.id);
  if (!order) {
    return res.status(404).json({ error: 'Order not found.' });
  }
  if (order.userId !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden.' });
  }
  return res.json({ order });
});

app.post('/api/orders/checkout', checkoutLimiter, requireAuth, async (req, res) => {
  const parsed = checkoutSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid checkout payload.' });
  }

  const db = readDb();
  let lineInputs = [];
  if (parsed.data.mode === 'cart') {
    lineInputs = db.carts[req.user.id] || [];
    if (lineInputs.length === 0) {
      return res.status(400).json({ error: 'Your cart is empty.' });
    }
  } else {
    lineInputs = [
      {
        productSlug: parsed.data.productSlug,
        planId: parsed.data.planId,
        quantity: parsed.data.quantity,
      },
    ];
  }

  // Strictly resolve authoritative items & prices on server
  const orderItems = [];
  let subtotalInr = 0;
  for (const input of lineInputs) {
    const resolved = resolveCatalogItem(input.productSlug, input.planId);
    if (!resolved) {
      return res.status(400).json({ error: `Invalid product/plan: ${input.productSlug}` });
    }
    const qty = Math.max(1, Math.min(20, Number.parseInt(input.quantity, 10) || 1));
    subtotalInr += resolved.plan.priceInr * qty;
    orderItems.push({
      productSlug: resolved.product.slug,
      productName: resolved.product.name,
      image: resolved.product.image,
      planId: resolved.plan.id,
      planLabel: resolved.plan.label,
      durationDays: resolved.plan.durationDays,
      unitPriceInr: resolved.plan.priceInr,
      quantity: qty,
    });
  }

  let appliedCouponCode = null;
  let discountInr = 0;
  let totalInr = subtotalInr;
  const rawCouponCode = String(parsed.data.couponCode || '').trim();
  if (rawCouponCode) {
    const evalRes = evaluateCoupon(db, rawCouponCode, subtotalInr);
    if (!evalRes.ok) {
      return res.status(evalRes.status || 400).json({ error: evalRes.error, code: 'INVALID_COUPON' });
    }
    appliedCouponCode = evalRes.code;
    discountInr = evalRes.discountInr;
    totalInr = evalRes.finalTotalInr;
  }

  const orderId = randomId();
  const orderNumber = generateOrderNumber();
  const nowIso = new Date().toISOString();

  // If Razorpay is configured, create a real Razorpay order and await verification
  if (hasRazorpay()) {
    try {
      const rpOrder = await createRazorpayOrder({
        amountInr: totalInr,
        receipt: orderNumber,
        notes: {
          orderId,
          userId: req.user.id,
          email: req.user.email,
        },
      });

      const pendingOrder = {
        id: orderId,
        orderNumber,
        userId: req.user.id,
        userEmail: req.user.email,
        currency: parsed.data.currency,
        subtotalInr,
        discountInr,
        couponCode: appliedCouponCode,
        totalInr,
        status: 'pending',
        sourceMode: parsed.data.mode,
        paymentProvider: 'razorpay',
        razorpayOrderId: rpOrder.id,
        razorpayPaymentId: null,
        items: orderItems,
        licenses: [],
        createdAt: nowIso,
        paidAt: null,
      };

      const couponOutcome = await mutateDb((s) => {
        if (appliedCouponCode) {
          const recheck = evaluateCoupon(s, appliedCouponCode, subtotalInr);
          if (!recheck.ok) {
            return { error: recheck.error, status: recheck.status || 400 };
          }
          recheck.coupon.usedCount = (recheck.coupon.usedCount || 0) + 1;
        }
        s.orders.push(pendingOrder);
        return { ok: true };
      });
      if (couponOutcome.error) {
        return res.status(couponOutcome.status || 400).json({ error: couponOutcome.error, code: 'INVALID_COUPON' });
      }

      return res.status(201).json({
        mode: 'razorpay',
        order: pendingOrder,
        razorpay: {
          keyId: CONFIG.razorpayKeyId,
          orderId: rpOrder.id,
          amount: rpOrder.amount,
          currency: rpOrder.currency,
          name: 'ArjunXCorporation',
          description: `Order ${orderNumber}`,
          prefill: {
            name: req.user.name,
            email: req.user.email,
          },
        },
      });
    } catch (err) {
      console.error('[payments:razorpay]', err);
      return res.status(502).json({ error: 'Unable to initialize payment gateway right now.' });
    }
  }

  // Sandbox mode: complete the real server-side order transaction & issue unique license keys
  const licenses = createLicensesForItems(orderItems);
  const completedOrder = {
    id: orderId,
    orderNumber,
    userId: req.user.id,
    userEmail: req.user.email,
    currency: parsed.data.currency,
    subtotalInr,
    discountInr,
    couponCode: appliedCouponCode,
    totalInr,
    status: 'paid',
    sourceMode: parsed.data.mode,
    paymentProvider: 'sandbox',
    razorpayOrderId: null,
    razorpayPaymentId: null,
    items: orderItems,
    licenses,
    createdAt: nowIso,
    paidAt: nowIso,
  };

  const sandboxOutcome = await mutateDb((s) => {
    if (appliedCouponCode) {
      const recheck = evaluateCoupon(s, appliedCouponCode, subtotalInr);
      if (!recheck.ok) {
        return { error: recheck.error, status: recheck.status || 400 };
      }
      recheck.coupon.usedCount = (recheck.coupon.usedCount || 0) + 1;
    }
    s.orders.push(completedOrder);
    if (parsed.data.mode === 'cart') {
      s.carts[req.user.id] = [];
    }
    return { ok: true };
  });
  if (sandboxOutcome.error) {
    return res.status(sandboxOutcome.status || 400).json({ error: sandboxOutcome.error, code: 'INVALID_COUPON' });
  }

  await sendOrderReceiptEmail({ to: req.user.email, name: req.user.name, order: completedOrder }).catch(
    (err) => console.error('[mail:receipt]', err.message)
  );
  notifyDiscordOrder({ order: completedOrder, user: req.user });

  return res.status(201).json({
    mode: 'sandbox',
    order: completedOrder,
  });
});

app.post('/api/orders/verify', checkoutLimiter, requireAuth, async (req, res) => {
  const parsed = verifySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid payment verification payload.' });
  }

  const db = readDb();
  const existing = db.orders.find((o) => o.id === parsed.data.orderId);
  if (!existing) {
    return res.status(404).json({ error: 'Order not found.' });
  }
  if (existing.userId !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden.' });
  }
  if (existing.status === 'paid') {
    return res.json({ ok: true, order: existing });
  }
  if (existing.razorpayOrderId !== parsed.data.razorpayOrderId) {
    return res.status(400).json({ error: 'Order ID mismatch.' });
  }

  const valid = verifyRazorpaySignature({
    razorpayOrderId: parsed.data.razorpayOrderId,
    razorpayPaymentId: parsed.data.razorpayPaymentId,
    razorpaySignature: parsed.data.razorpaySignature,
  });
  if (!valid) {
    return res.status(400).json({ error: 'Payment signature verification failed.' });
  }

  const updated = await mutateDb((s) => {
    const target = s.orders.find((o) => o.id === existing.id);
    target.status = 'paid';
    target.razorpayPaymentId = parsed.data.razorpayPaymentId;
    target.paidAt = new Date().toISOString();
    target.licenses = createLicensesForItems(target.items);
    if (target.sourceMode === 'cart') {
      s.carts[req.user.id] = [];
    }
    return target;
  });

  await sendOrderReceiptEmail({ to: req.user.email, name: req.user.name, order: updated }).catch(
    (err) => console.error('[mail:receipt]', err.message)
  );
  notifyDiscordOrder({ order: updated, user: req.user });

  return res.json({ ok: true, order: updated });
});

// ========================
// ADMIN MANAGEMENT API
// ========================
function buildUserRows(db) {
  return db.users.map((u) => {
    const userOrders = db.orders.filter((o) => o.userId === u.id);
    const paidOrders = userOrders.filter((o) => o.status === 'paid');
    const totalSpentInr = paidOrders.reduce((sum, o) => sum + o.totalInr, 0);
    const licensesCount = userOrders.reduce((sum, o) => sum + (o.licenses?.length || 0), 0);
    const activeSessionsCount = db.sessions.filter((s) => s.userId === u.id).length;
    const sortedOrders = [...userOrders].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return {
      ...safeUser(u),
      ordersCount: userOrders.length,
      paidOrdersCount: paidOrders.length,
      totalSpentInr,
      licensesCount,
      activeSessionsCount,
      lastOrderAt: sortedOrders[0]?.createdAt || null,
    };
  });
}

function buildOrderRows(db) {
  const userMap = new Map(db.users.map((u) => [u.id, u]));
  return [...db.orders]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((o) => {
      const owner = userMap.get(o.userId);
      return {
        ...o,
        userName: owner?.name || 'Unknown',
        userEmail: o.userEmail || owner?.email || 'unknown',
        notes: o.notes || '',
      };
    });
}

function buildLicenseRows(db) {
  const userMap = new Map(db.users.map((u) => [u.id, u]));
  const rows = [];
  for (const o of db.orders) {
    const owner = userMap.get(o.userId);
    for (const lic of o.licenses || []) {
      rows.push({
        ...lic,
        orderId: o.id,
        orderNumber: o.orderNumber,
        userId: o.userId,
        userName: owner?.name || 'Unknown',
        userEmail: o.userEmail || owner?.email || 'unknown',
      });
    }
  }
  return rows.sort((a, b) => new Date(b.issuedAt).getTime() - new Date(a.issuedAt).getTime());
}

const adminUserPatchSchema = z.object({
  role: z.enum(['user', 'admin']).optional(),
  status: z.enum(['active', 'suspended']).optional(),
});

const adminUserTokensSchema = z.object({
  delta: z
    .number()
    .int('Token amount must be a whole number.')
    .refine((v) => v !== 0 && Math.abs(v) <= 100000, {
      message: 'Token adjustment must be non-zero and within ±100,000.',
    }),
  note: z.string().trim().max(160).optional().default(''),
});

const adminOrderPatchSchema = z.object({
  status: z.enum(['pending', 'paid', 'refunded', 'cancelled']).optional(),
  notes: z.string().trim().max(500).optional(),
  revokeLicenses: z.boolean().optional(),
});

const adminLicensePatchSchema = z.object({
  status: z.enum(['active', 'revoked']),
});

function buildOverviewData(db) {
  const paidOrders = db.orders.filter((o) => o.status === 'paid');
  const revenueInr = paidOrders.reduce((sum, o) => sum + o.totalInr, 0);
  const allLicenses = buildLicenseRows(db);

  // 14-day revenue breakdown
  const dayBuckets = new Map();
  for (let i = 13; i >= 0; i -= 1) {
    const d = new Date();
    d.setUTCHours(0, 0, 0, 0);
    d.setUTCDate(d.getUTCDate() - i);
    const key = d.toISOString().slice(0, 10);
    dayBuckets.set(key, { date: key, revenueInr: 0, orders: 0 });
  }
  for (const o of paidOrders) {
    const key = String(o.paidAt || o.createdAt).slice(0, 10);
    const bucket = dayBuckets.get(key);
    if (bucket) {
      bucket.revenueInr += o.totalInr;
      bucket.orders += 1;
    }
  }

  // Top products by revenue
  const productTotals = new Map();
  for (const o of paidOrders) {
    for (const item of o.items || []) {
      const curr = productTotals.get(item.productSlug) || {
        productSlug: item.productSlug,
        productName: item.productName,
        units: 0,
        revenueInr: 0,
      };
      curr.units += item.quantity;
      curr.revenueInr += item.unitPriceInr * item.quantity;
      productTotals.set(item.productSlug, curr);
    }
  }
  const topProducts = [...productTotals.values()].sort((a, b) => b.revenueInr - a.revenueInr);

  const recentOrders = buildOrderRows(db)
    .slice(0, 20)
    .map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      userName: o.userName,
      userEmail: o.userEmail,
      totalInr: o.totalInr,
      status: o.status,
      paymentProvider: o.paymentProvider,
      itemCount: o.items.reduce((sum, i) => sum + i.quantity, 0),
      createdAt: o.createdAt,
    }));

  return {
    storageMode: getActiveStorageMode(),
    usersCount: db.users.length,
    activeUsersCount: db.users.filter((u) => (u.status || 'active') === 'active').length,
    suspendedUsersCount: db.users.filter((u) => u.status === 'suspended').length,
    totalOrders: db.orders.length,
    paidOrders: paidOrders.length,
    pendingOrders: db.orders.filter((o) => o.status === 'pending').length,
    refundedOrders: db.orders.filter((o) => o.status === 'refunded').length,
    revenueInr,
    totalLicenses: allLicenses.length,
    activeLicenses: allLicenses.filter((l) => l.status === 'active').length,
    revokedLicenses: allLicenses.filter((l) => l.status === 'revoked').length,
    revenueByDay: [...dayBuckets.values()],
    topProducts,
    recentOrders,
  };
}

/** Single-request admin bootstrap eliminates parallel cold-start waterfalls on Vercel. */
app.get('/api/admin/bootstrap', requireAuth, requireAdmin, (_req, res) => {
  const db = readDb();
  const users = buildUserRows(db).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const orders = buildOrderRows(db);
  const licenses = buildLicenseRows(db);
  const auditLogs = [...(db.auditLogs || [])]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 120);
  const osintLogs = [...(db.osintLogs || [])]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 250);
  const tokenRequests = [...(db.tokenRequests || [])]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 150);
  const notifications = buildAdminNotificationRows(db);
  const coupons = [...(db.coupons || [])].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const tickets = [...(db.tickets || [])].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const siteSettings = getLiveSettings(db);

  return res.json({
    overview: buildOverviewData(db),
    users,
    orders,
    licenses,
    auditLogs,
    osintLogs,
    tokenRequests,
    notifications,
    coupons,
    tickets,
    siteSettings,
  });
});

// ========================
// COUPONS, TICKETS, REFERRALS & SITE SETTINGS API
// ========================
const couponValidateSchema = z.object({
  code: z.string().trim().min(1).max(32),
  subtotalInr: z.number().min(1).max(10000000),
});

const adminCouponCreateSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3, 'Code must be at least 3 characters.')
    .max(24, 'Code is too long.')
    .regex(/^[A-Za-z0-9_-]+$/, 'Use letters, numbers, - or _ only.'),
  type: z.enum(['percent', 'fixed']),
  value: z.number().min(1).max(100000),
  minOrderInr: z.number().min(0).max(1000000).optional().default(0),
  maxUses: z.number().int().min(0).max(1000000).optional().default(0),
  expiresInDays: z.number().min(0).max(3650).optional().nullable(),
});

const adminCouponPatchSchema = z.object({
  active: z.boolean().optional(),
  maxUses: z.number().int().min(0).max(1000000).optional(),
  value: z.number().min(1).max(100000).optional(),
});

app.post('/api/coupons/validate', checkoutLimiter, (req, res) => {
  const parsed = couponValidateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Enter a valid promo code and order amount.' });
  }
  const result = evaluateCoupon(readDb(), parsed.data.code, parsed.data.subtotalInr);
  if (!result.ok) {
    return res.status(result.status || 400).json({ error: result.error });
  }
  return res.json({
    valid: true,
    code: result.code,
    type: result.type,
    value: result.value,
    discountInr: result.discountInr,
    subtotalInr: result.subtotalInr,
    finalTotalInr: result.finalTotalInr,
  });
});

app.get('/api/admin/coupons', requireAuth, requireAdmin, (_req, res) => {
  const coupons = [...(readDb().coupons || [])].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  return res.json({ coupons });
});

app.post('/api/admin/coupons', requireAuth, requireAdmin, async (req, res) => {
  const parsed = adminCouponCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid coupon data.' });
  }
  if (parsed.data.type === 'percent' && parsed.data.value > 95) {
    return res.status(400).json({ error: 'Percent discount cannot exceed 95%.' });
  }
  const code = parsed.data.code.toUpperCase();
  const outcome = await mutateDb((db) => {
    if (!Array.isArray(db.coupons)) db.coupons = [];
    if (db.coupons.some((c) => c.code === code)) {
      return { error: `Promo code "${code}" already exists.`, status: 409 };
    }
    const now = new Date().toISOString();
    const record = {
      id: randomId(),
      code,
      type: parsed.data.type,
      value: parsed.data.value,
      minOrderInr: Math.round(parsed.data.minOrderInr || 0),
      maxUses: parsed.data.maxUses || 0,
      usedCount: 0,
      active: true,
      expiresAt:
        parsed.data.expiresInDays && parsed.data.expiresInDays > 0
          ? new Date(Date.now() + parsed.data.expiresInDays * 86400 * 1000).toISOString()
          : null,
      createdBy: req.user.email,
      createdAt: now,
      updatedAt: now,
    };
    db.coupons.push(record);
    appendAudit(db, {
      actorEmail: req.user.email,
      action: 'admin.coupon.created',
      targetType: 'coupon',
      targetId: record.code,
      summary: `Created coupon ${record.code} (${record.type === 'percent' ? `${record.value}%` : `₹${record.value}`} off)`,
    });
    return { coupon: record };
  });
  if (outcome.error) return res.status(outcome.status || 400).json({ error: outcome.error });
  return res.status(201).json(outcome);
});

app.patch('/api/admin/coupons/:id', requireAuth, requireAdmin, async (req, res) => {
  const parsed = adminCouponPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid coupon update.' });
  }
  const outcome = await mutateDb((db) => {
    const c = (db.coupons || []).find((x) => x.id === req.params.id);
    if (!c) return { error: 'Coupon not found.', status: 404 };
    if (typeof parsed.data.active === 'boolean') c.active = parsed.data.active;
    if (typeof parsed.data.maxUses === 'number') c.maxUses = parsed.data.maxUses;
    if (typeof parsed.data.value === 'number') {
      c.value = c.type === 'percent' ? Math.min(95, parsed.data.value) : parsed.data.value;
    }
    c.updatedAt = new Date().toISOString();
    appendAudit(db, {
      actorEmail: req.user.email,
      action: 'admin.coupon.updated',
      targetType: 'coupon',
      targetId: c.code,
      summary: `Updated coupon ${c.code} (${c.active ? 'active' : 'paused'})`,
    });
    return { coupon: c };
  });
  if (outcome.error) return res.status(outcome.status || 400).json({ error: outcome.error });
  return res.json(outcome);
});

app.delete('/api/admin/coupons/:id', requireAuth, requireAdmin, async (req, res) => {
  const outcome = await mutateDb((db) => {
    if (!Array.isArray(db.coupons)) db.coupons = [];
    const idx = db.coupons.findIndex((x) => x.id === req.params.id);
    if (idx === -1) return { error: 'Coupon not found.', status: 404 };
    const [removed] = db.coupons.splice(idx, 1);
    appendAudit(db, {
      actorEmail: req.user.email,
      action: 'admin.coupon.deleted',
      targetType: 'coupon',
      targetId: removed.code,
      summary: `Deleted coupon ${removed.code}`,
    });
    return { ok: true };
  });
  if (outcome.error) return res.status(outcome.status || 400).json({ error: outcome.error });
  return res.json({ ok: true });
});

// Tickets / Custom Quotes
const ticketCreateSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name.').max(80),
  email: z.string().trim().email('Enter a valid email address.').max(140),
  category: z.enum(['project_quote', 'osint_inquiry', 'support', 'billing']).default('project_quote'),
  subject: z.string().trim().min(3, 'Enter a short subject.').max(120),
  message: z.string().trim().min(10, 'Tell us a bit more (min 10 characters).').max(2000),
  budgetOrOrder: z.string().trim().max(100).optional().default(''),
});

const ticketPatchSchema = z.object({
  status: z.enum(['open', 'replied', 'closed']).optional(),
  adminReply: z.string().trim().max(2000).optional(),
});

const ticketLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many inquiries sent. Please wait a few minutes.' },
});

function notifyDiscordTicket(ticket) {
  if (!hasDiscordWebhook()) return;
  fetch(CONFIG.discordWebhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      embeds: [
        {
          title: `New Ticket · ${ticket.ticketNumber}`,
          color: 0xef4444,
          fields: [
            { name: 'From', value: `${ticket.name} (${ticket.email})`, inline: true },
            { name: 'Category', value: ticket.category.replace('_', ' '), inline: true },
            { name: 'Subject', value: ticket.subject },
            { name: 'Message', value: ticket.message.slice(0, 900) },
          ],
          timestamp: ticket.createdAt,
        },
      ],
    }),
  }).catch(() => {});
}

app.post('/api/tickets', ticketLimiter, async (req, res) => {
  const parsed = ticketCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid inquiry.' });
  }
  const auth = getAuthenticatedSession(req);
  const now = new Date().toISOString();
  const ticketNumber = `AXT-${String(Date.now()).slice(-6)}`;
  const record = {
    id: randomId(),
    ticketNumber,
    userId: auth?.user?.id || null,
    name: parsed.data.name,
    email: parsed.data.email.toLowerCase(),
    category: parsed.data.category,
    subject: parsed.data.subject,
    message: parsed.data.message,
    budgetOrOrder: parsed.data.budgetOrOrder || '',
    status: 'open',
    adminReply: '',
    repliedBy: null,
    repliedAt: null,
    createdAt: now,
    updatedAt: now,
  };
  await mutateDb((db) => {
    if (!Array.isArray(db.tickets)) db.tickets = [];
    db.tickets.push(record);
    appendAudit(db, {
      actorEmail: record.email,
      action: 'ticket.created',
      targetType: 'ticket',
      targetId: record.ticketNumber,
      summary: `Ticket ${record.ticketNumber} (${record.category}): "${record.subject}"`,
    });
  });
  notifyDiscordTicket(record);
  return res.status(201).json({ ticket: record });
});

app.get('/api/tickets/mine', requireAuth, (req, res) => {
  const tickets = [...(readDb().tickets || [])]
    .filter((t) => t.userId === req.user.id || t.email === req.user.email)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 40);
  return res.json({ tickets });
});

app.get('/api/admin/tickets', requireAuth, requireAdmin, (_req, res) => {
  const tickets = [...(readDb().tickets || [])].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  return res.json({ tickets });
});

app.patch('/api/admin/tickets/:id', requireAuth, requireAdmin, async (req, res) => {
  const parsed = ticketPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid ticket update.' });
  }
  const outcome = await mutateDb((db) => {
    const t = (db.tickets || []).find((x) => x.id === req.params.id);
    if (!t) return { error: 'Ticket not found.', status: 404 };
    const now = new Date().toISOString();
    const replyChanged =
      typeof parsed.data.adminReply === 'string' &&
      parsed.data.adminReply.trim() &&
      parsed.data.adminReply.trim() !== t.adminReply;

    if (typeof parsed.data.adminReply === 'string') {
      t.adminReply = parsed.data.adminReply.trim();
      if (t.adminReply) {
        t.repliedBy = req.user.email;
        t.repliedAt = now;
      }
    }
    if (parsed.data.status) {
      t.status = parsed.data.status;
    } else if (replyChanged && t.status === 'open') {
      t.status = 'replied';
    }
    t.updatedAt = now;

    // Auto-notify signed-in ticket owner when admin replies!
    if (replyChanged) {
      const targetUser = db.users.find(
        (u) => (t.userId && u.id === t.userId) || u.email === t.email
      );
      if (targetUser) {
        if (!Array.isArray(db.notifications)) db.notifications = [];
        db.notifications.push({
          id: randomId(),
          title: `Reply on ${t.ticketNumber}: ${t.subject.slice(0, 60)}`,
          message: t.adminReply.slice(0, 500),
          tone: 'info',
          displayType: 'bell',
          targetScope: 'user',
          targetUserId: targetUser.id,
          targetUserEmail: targetUser.email,
          targetUserName: targetUser.name,
          ctaLabel: 'View Ticket',
          ctaUrl: '/contact#my-tickets',
          active: true,
          expiresAt: null,
          readBy: [],
          dismissedBy: [],
          createdBy: req.user.email,
          createdAt: now,
          updatedAt: now,
        });
      }
    }

    appendAudit(db, {
      actorEmail: req.user.email,
      action: 'admin.ticket.updated',
      targetType: 'ticket',
      targetId: t.ticketNumber,
      summary: `Ticket ${t.ticketNumber} → ${t.status}${replyChanged ? ' (replied)' : ''}`,
    });
    return { ticket: t };
  });
  if (outcome.error) return res.status(outcome.status || 400).json({ error: outcome.error });
  return res.json(outcome);
});

// Referrals
app.get('/api/referrals/me', requireAuth, async (req, res) => {
  let code = readDb().users.find((u) => u.id === req.user.id)?.referralCode || null;
  if (!code) {
    const resAssign = await mutateDb((db) => {
      const u = db.users.find((x) => x.id === req.user.id);
      if (!u) return null;
      if (!u.referralCode) u.referralCode = generateReferralCode(db.users);
      return u.referralCode;
    });
    code = resAssign;
  }
  const db = readDb();
  const bonus = getLiveSettings(db).referralBonusTokens;
  const referred = db.users
    .filter((u) => u.referredBy === req.user.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 25)
    .map((u) => ({
      name: u.name,
      maskedEmail: maskEmailAddress(u.email),
      joinedAt: u.createdAt,
    }));

  return res.json({
    referralCode: code || 'AX-NEW',
    referralsCount: referred.length,
    bonusPerReferral: bonus,
    totalBonusEarned: referred.length * bonus,
    referrals: referred,
  });
});

// Site Settings (Maintenance Mode + Dynamic Token Economy)
const adminSettingsPatchSchema = z.object({
  maintenanceMode: z.boolean().optional(),
  maintenanceMessage: z.string().trim().min(5).max(280).optional(),
  freeSignupTokens: z.number().int().min(0).max(5000).optional(),
  osintVehicleCost: z.number().int().min(1).max(1000).optional(),
  referralBonusTokens: z.number().int().min(0).max(1000).optional(),
});

app.get('/api/admin/settings', requireAuth, requireAdmin, (_req, res) => {
  return res.json({ settings: getLiveSettings(readDb()) });
});

app.patch('/api/admin/settings', requireAuth, requireAdmin, async (req, res) => {
  const parsed = adminSettingsPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid settings.' });
  }
  const outcome = await mutateDb((db) => {
    const current = getLiveSettings(db);
    const next = {
      ...current,
      ...parsed.data,
      updatedBy: req.user.email,
      updatedAt: new Date().toISOString(),
    };
    db.siteSettings = next;
    appendAudit(db, {
      actorEmail: req.user.email,
      action: 'admin.settings.updated',
      targetType: 'settings',
      targetId: 'global',
      summary: `Settings updated (maint: ${next.maintenanceMode ? 'ON' : 'OFF'}, signup: ${next.freeSignupTokens}tok, cost: ${next.osintVehicleCost}tok, ref: ${next.referralBonusTokens}tok)`,
    });
    return { settings: next };
  });
  return res.json(outcome);
});

// ========================
// NOTIFICATIONS, BROADCASTS & POP-UP MESSAGES API
// ========================
function sanitizeCtaUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (s.startsWith('/') && !s.startsWith('//')) return s.slice(0, 240);
  try {
    const parsed = new URL(s);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString().slice(0, 300);
    }
  } catch {
    // invalid URL
  }
  return '';
}

function buildAdminNotificationRows(db) {
  return [...(db.notifications || [])]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 200)
    .map((n) => ({
      id: n.id,
      title: n.title,
      message: n.message,
      tone: n.tone,
      displayType: n.displayType,
      targetScope: n.targetScope,
      targetUserId: n.targetUserId || null,
      targetUserEmail: n.targetUserEmail || null,
      targetUserName: n.targetUserName || null,
      ctaLabel: n.ctaLabel || '',
      ctaUrl: n.ctaUrl || '',
      active: Boolean(n.active),
      expiresAt: n.expiresAt || null,
      readCount: Array.isArray(n.readBy) ? n.readBy.length : 0,
      dismissedCount: Array.isArray(n.dismissedBy) ? n.dismissedBy.length : 0,
      createdBy: n.createdBy || 'admin',
      createdAt: n.createdAt,
      updatedAt: n.updatedAt || n.createdAt,
    }));
}

function projectClientNotification(n, userId) {
  const readBy = Array.isArray(n.readBy) ? n.readBy : [];
  const dismissedBy = Array.isArray(n.dismissedBy) ? n.dismissedBy : [];
  return {
    id: n.id,
    title: n.title,
    message: n.message,
    tone: n.tone || 'promo',
    displayType: n.displayType || 'bell',
    targetScope: n.targetScope || 'all',
    ctaLabel: n.ctaLabel || '',
    ctaUrl: n.ctaUrl || '',
    expiresAt: n.expiresAt || null,
    isRead: userId ? readBy.includes(userId) : false,
    isDismissed: userId ? dismissedBy.includes(userId) : false,
    createdAt: n.createdAt,
  };
}

function isNotificationVisible(n, userId, nowMs = Date.now()) {
  if (!n || !n.active) return false;
  if (n.expiresAt) {
    const exp = new Date(n.expiresAt).getTime();
    if (Number.isFinite(exp) && exp <= nowMs) return false;
  }
  if (n.targetScope === 'user') {
    return Boolean(userId && n.targetUserId === userId);
  }
  return true;
}

const notificationCreateSchema = z.object({
  title: z.string().trim().min(2, 'Title must be at least 2 characters.').max(100),
  message: z.string().trim().min(2, 'Message must be at least 2 characters.').max(600),
  tone: z.enum(['promo', 'info', 'success', 'warning', 'urgent']).default('promo'),
  displayType: z.enum(['popup', 'banner', 'bell', 'toast']).default('popup'),
  targetScope: z.enum(['all', 'user']).default('all'),
  targetUserId: z.string().trim().max(120).optional().nullable(),
  ctaLabel: z.string().trim().max(40).optional().default(''),
  ctaUrl: z.string().trim().max(300).optional().default(''),
  expiresInHours: z.number().min(0).max(24 * 90).optional().nullable(),
});

const notificationPatchSchema = z.object({
  active: z.boolean().optional(),
  title: z.string().trim().min(2).max(100).optional(),
  message: z.string().trim().min(2).max(600).optional(),
  tone: z.enum(['promo', 'info', 'success', 'warning', 'urgent']).optional(),
  displayType: z.enum(['popup', 'banner', 'bell', 'toast']).optional(),
  ctaLabel: z.string().trim().max(40).optional(),
  ctaUrl: z.string().trim().max(300).optional(),
});

const notificationAckSchema = z.object({
  action: z.enum(['read', 'dismiss']),
});

app.get('/api/notifications/active', (req, res) => {
  const auth = getAuthenticatedSession(req);
  const userId = auth?.user?.id || null;
  const nowMs = Date.now();
  const visible = [...(readDb().notifications || [])]
    .filter((n) => isNotificationVisible(n, userId, nowMs))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 40)
    .map((n) => projectClientNotification(n, userId));

  const unreadCount = userId ? visible.filter((n) => !n.isRead).length : 0;
  return res.json({ items: visible, unreadCount });
});

app.post('/api/notifications/read-all', requireAuth, async (req, res) => {
  const userId = req.user.id;
  const nowMs = Date.now();
  await mutateDb((db) => {
    if (!Array.isArray(db.notifications)) db.notifications = [];
    for (const n of db.notifications) {
      if (!isNotificationVisible(n, userId, nowMs)) continue;
      if (!Array.isArray(n.readBy)) n.readBy = [];
      if (!n.readBy.includes(userId)) n.readBy.push(userId);
    }
  });
  return res.json({ ok: true });
});

app.post('/api/notifications/:id/ack', requireAuth, async (req, res) => {
  const parsed = notificationAckSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid acknowledgment action.' });
  }
  const userId = req.user.id;
  const notifId = req.params.id;
  const result = await mutateDb((db) => {
    const n = (db.notifications || []).find((item) => item.id === notifId);
    if (!n || (n.targetScope === 'user' && n.targetUserId !== userId)) {
      return { error: 'Notification not found.', status: 404 };
    }
    if (!Array.isArray(n.readBy)) n.readBy = [];
    if (!Array.isArray(n.dismissedBy)) n.dismissedBy = [];
    if (!n.readBy.includes(userId)) n.readBy.push(userId);
    if (parsed.data.action === 'dismiss' && !n.dismissedBy.includes(userId)) {
      n.dismissedBy.push(userId);
    }
    return { item: projectClientNotification(n, userId) };
  });
  if (result.error) return res.status(result.status).json({ error: result.error });
  return res.json(result);
});

app.get('/api/admin/notifications', requireAuth, requireAdmin, (_req, res) => {
  return res.json({ notifications: buildAdminNotificationRows(readDb()) });
});

app.post('/api/admin/notifications', requireAuth, requireAdmin, async (req, res) => {
  const parsed = notificationCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid notification payload.',
    });
  }

  const rawCtaUrl = parsed.data.ctaUrl || '';
  const safeUrl = rawCtaUrl ? sanitizeCtaUrl(rawCtaUrl) : '';
  if (rawCtaUrl && !safeUrl) {
    return res.status(400).json({
      error: 'CTA link must be a relative path (e.g. /products) or an https:// URL.',
    });
  }

  const outcome = await mutateDb((db) => {
    if (!Array.isArray(db.notifications)) db.notifications = [];
    let targetUser = null;
    if (parsed.data.targetScope === 'user') {
      if (!parsed.data.targetUserId) {
        return { error: 'Select a target user for personal notifications.', status: 400 };
      }
      targetUser = db.users.find((u) => u.id === parsed.data.targetUserId);
      if (!targetUser) {
        return { error: 'Selected user was not found.', status: 404 };
      }
    }

    const now = new Date().toISOString();
    const expiresAt =
      parsed.data.expiresInHours && parsed.data.expiresInHours > 0
        ? new Date(Date.now() + parsed.data.expiresInHours * 3600 * 1000).toISOString()
        : null;

    const record = {
      id: randomId(),
      title: parsed.data.title,
      message: parsed.data.message,
      tone: parsed.data.tone,
      displayType: parsed.data.displayType,
      targetScope: parsed.data.targetScope,
      targetUserId: targetUser ? targetUser.id : null,
      targetUserEmail: targetUser ? targetUser.email : null,
      targetUserName: targetUser ? targetUser.name : null,
      ctaLabel: parsed.data.ctaLabel || '',
      ctaUrl: safeUrl,
      active: true,
      expiresAt,
      readBy: [],
      dismissedBy: [],
      createdBy: req.user.email,
      createdAt: now,
      updatedAt: now,
    };

    db.notifications.push(record);
    appendAudit(db, {
      actorEmail: req.user.email,
      action:
        record.targetScope === 'user'
          ? 'admin.notification.personal'
          : 'admin.notification.broadcast',
      targetType: 'notification',
      targetId: record.id,
      summary:
        record.targetScope === 'user'
          ? `Sent ${record.displayType} to ${targetUser.email}: "${record.title}"`
          : `Broadcast ${record.displayType} to all users: "${record.title}"`,
    });

    return { record: buildAdminNotificationRows(db).find((r) => r.id === record.id) };
  });

  if (outcome.error) return res.status(outcome.status || 400).json({ error: outcome.error });
  return res.status(201).json({ notification: outcome.record });
});

app.patch('/api/admin/notifications/:id', requireAuth, requireAdmin, async (req, res) => {
  const parsed = notificationPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid notification update.',
    });
  }
  const safeUrl =
    typeof parsed.data.ctaUrl === 'string' && parsed.data.ctaUrl.trim()
      ? sanitizeCtaUrl(parsed.data.ctaUrl)
      : parsed.data.ctaUrl === ''
        ? ''
        : undefined;
  if (parsed.data.ctaUrl && !safeUrl) {
    return res.status(400).json({ error: 'CTA link must be a relative path or https:// URL.' });
  }

  const targetId = req.params.id;
  const outcome = await mutateDb((db) => {
    const rec = (db.notifications || []).find((n) => n.id === targetId);
    if (!rec) return { error: 'Notification not found.', status: 404 };

    if (typeof parsed.data.active === 'boolean') rec.active = parsed.data.active;
    if (parsed.data.title !== undefined) rec.title = parsed.data.title;
    if (parsed.data.message !== undefined) rec.message = parsed.data.message;
    if (parsed.data.tone !== undefined) rec.tone = parsed.data.tone;
    if (parsed.data.displayType !== undefined) rec.displayType = parsed.data.displayType;
    if (parsed.data.ctaLabel !== undefined) rec.ctaLabel = parsed.data.ctaLabel;
    if (safeUrl !== undefined) rec.ctaUrl = safeUrl;
    rec.updatedAt = new Date().toISOString();

    appendAudit(db, {
      actorEmail: req.user.email,
      action: 'admin.notification.updated',
      targetType: 'notification',
      targetId: rec.id,
      summary: `Updated notification "${rec.title}" (${rec.active ? 'active' : 'paused'})`,
    });

    return { record: buildAdminNotificationRows(db).find((r) => r.id === rec.id) };
  });

  if (outcome.error) return res.status(outcome.status || 400).json({ error: outcome.error });
  return res.json({ notification: outcome.record });
});

app.delete('/api/admin/notifications/:id', requireAuth, requireAdmin, async (req, res) => {
  const targetId = req.params.id;
  const outcome = await mutateDb((db) => {
    if (!Array.isArray(db.notifications)) db.notifications = [];
    const idx = db.notifications.findIndex((n) => n.id === targetId);
    if (idx === -1) return { error: 'Notification not found.', status: 404 };
    const [removed] = db.notifications.splice(idx, 1);
    appendAudit(db, {
      actorEmail: req.user.email,
      action: 'admin.notification.deleted',
      targetType: 'notification',
      targetId,
      summary: `Deleted notification "${removed.title}"`,
    });
    return { ok: true };
  });
  if (outcome.error) return res.status(outcome.status || 400).json({ error: outcome.error });
  return res.json({ ok: true });
});

const adminTokenRequestPatchSchema = z.object({
  action: z.enum(['approve', 'reject']),
  grantTokens: z.number().int().min(1).max(100000).optional(),
  adminNote: z.string().trim().max(240).optional().default(''),
});

app.patch('/api/admin/token-requests/:id', requireAuth, requireAdmin, async (req, res) => {
  const parsed = adminTokenRequestPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid token request action.',
    });
  }

  const targetId = req.params.id;
  const outcome = await mutateDb((db) => {
    if (!Array.isArray(db.tokenRequests)) db.tokenRequests = [];
    const reqRec = db.tokenRequests.find((r) => r.id === targetId);
    if (!reqRec) return { error: 'Token request not found.', status: 404 };
    if (reqRec.status !== 'pending') {
      return { error: `Request is already ${reqRec.status}.`, status: 400 };
    }

    const now = new Date().toISOString();
    reqRec.adminNote = parsed.data.adminNote || '';
    reqRec.resolvedBy = req.user.email;
    reqRec.resolvedAt = now;
    reqRec.updatedAt = now;

    if (parsed.data.action === 'approve') {
      const targetUser = db.users.find((u) => u.id === reqRec.userId);
      if (!targetUser) return { error: 'Requesting user no longer exists.', status: 404 };
      const grantAmount = parsed.data.grantTokens ?? reqRec.requestedTokens;
      const previous = normalizeTokens(targetUser.osintTokens);
      const next = previous + grantAmount;
      targetUser.osintTokens = next;
      reqRec.status = 'approved';
      reqRec.grantedTokens = grantAmount;
      if (!Array.isArray(db.notifications)) db.notifications = [];
      db.notifications.push({
        id: randomId(),
        title: `+${grantAmount} OSINT Tokens Credited`,
        message: `Your token request has been approved by the admin. New balance: ${next} tokens.`,
        tone: 'success',
        displayType: 'bell',
        targetScope: 'user',
        targetUserId: targetUser.id,
        targetUserEmail: targetUser.email,
        targetUserName: targetUser.name,
        ctaLabel: 'Open OSINT',
        ctaUrl: '/osint#vehicle-lookup',
        active: true,
        expiresAt: null,
        readBy: [],
        dismissedBy: [],
        createdBy: req.user.email,
        createdAt: now,
        updatedAt: now,
      });
      appendAudit(db, {
        actorEmail: req.user.email,
        action: 'admin.token_request.approved',
        targetType: 'token_request',
        targetId: reqRec.id,
        summary: `Approved token request for ${targetUser.email}: +${grantAmount} (${previous} → ${next})`,
      });
      return { request: reqRec, user: buildUserRows(db).find((u) => u.id === targetUser.id) };
    }

    reqRec.status = 'rejected';
    appendAudit(db, {
      actorEmail: req.user.email,
      action: 'admin.token_request.rejected',
      targetType: 'token_request',
      targetId: reqRec.id,
      summary: `Rejected token request for ${reqRec.userEmail} (${reqRec.requestedTokens} tokens)`,
    });
    return { request: reqRec, user: null };
  });

  if (outcome.error) {
    return res.status(outcome.status || 400).json({ error: outcome.error });
  }
  return res.json(outcome);
});

app.get('/api/admin/osint/health', requireAuth, requireAdmin, async (_req, res) => {
  const health = await checkVehicleOsintHealth();
  return res.json(health);
});

app.get('/api/admin/osint/logs', requireAuth, requireAdmin, (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const status = String(req.query.status || 'all').toLowerCase();
  let logs = [...(readDb().osintLogs || [])].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  if (q) {
    logs = logs.filter(
      (l) =>
        (l.query || '').toLowerCase().includes(q) ||
        (l.userName || '').toLowerCase().includes(q) ||
        (l.userEmail || '').toLowerCase().includes(q) ||
        (l.vehicleTitle || '').toLowerCase().includes(q) ||
        (l.ownerName || '').toLowerCase().includes(q)
    );
  }
  if (['success', 'not_found', 'error'].includes(status)) {
    logs = logs.filter((l) => l.status === status);
  }
  return res.json({ logs: logs.slice(0, 250) });
});

app.get('/api/admin/overview', requireAuth, requireAdmin, (_req, res) => {
  return res.json(buildOverviewData(readDb()));
});

app.get('/api/admin/users', requireAuth, requireAdmin, (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const role = String(req.query.role || 'all').toLowerCase();
  const status = String(req.query.status || 'all').toLowerCase();

  let users = buildUserRows(readDb()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  if (q) {
    users = users.filter(
      (u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
    );
  }
  if (role === 'admin' || role === 'user') {
    users = users.filter((u) => u.role === role);
  }
  if (status === 'active' || status === 'suspended') {
    users = users.filter((u) => u.status === status);
  }
  return res.json({ users });
});

app.patch('/api/admin/users/:id', requireAuth, requireAdmin, async (req, res) => {
  const parsed = adminUserPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update payload.' });
  }
  const targetId = req.params.id;
  if (targetId === req.user.id && (parsed.data.status === 'suspended' || parsed.data.role === 'user')) {
    return res.status(400).json({ error: 'You cannot suspend or demote your own admin account.' });
  }

  const updated = await mutateDb((db) => {
    const target = db.users.find((u) => u.id === targetId);
    if (!target) return null;
    const changes = [];
    if (parsed.data.role && parsed.data.role !== target.role) {
      changes.push(`role ${target.role} → ${parsed.data.role}`);
      target.role = parsed.data.role;
    }
    if (parsed.data.status && parsed.data.status !== (target.status || 'active')) {
      changes.push(`status ${target.status || 'active'} → ${parsed.data.status}`);
      target.status = parsed.data.status;
      if (parsed.data.status === 'suspended') {
        db.sessions = db.sessions.filter((s) => s.userId !== target.id);
      }
    }
    if (changes.length > 0) {
      appendAudit(db, {
        actorEmail: req.user.email,
        action: 'admin.user.updated',
        targetType: 'user',
        targetId: target.id,
        summary: `Updated ${target.email}: ${changes.join(', ')}`,
      });
    }
    return buildUserRows(db).find((u) => u.id === target.id);
  });

  if (!updated) return res.status(404).json({ error: 'User not found.' });
  return res.json({ user: updated });
});

app.patch('/api/admin/users/:id/tokens', requireAuth, requireAdmin, async (req, res) => {
  const parsed = adminUserTokensSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid token adjustment.',
    });
  }

  const targetId = req.params.id;
  const outcome = await mutateDb((db) => {
    const target = db.users.find((u) => u.id === targetId);
    if (!target) return { error: 'User not found.', status: 404 };

    const previous = normalizeTokens(target.osintTokens);
    const next = previous + parsed.data.delta;
    if (next < 0) {
      return {
        error: `Cannot deduct ${Math.abs(parsed.data.delta)} tokens (user balance is ${previous}).`,
        status: 400,
      };
    }

    target.osintTokens = next;
    const isGrant = parsed.data.delta > 0;
    const sign = isGrant ? `+${parsed.data.delta}` : `${parsed.data.delta}`;
    const noteSuffix = parsed.data.note ? ` · ${parsed.data.note}` : '';
    appendAudit(db, {
      actorEmail: req.user.email,
      action: isGrant ? 'admin.user.tokens_grant' : 'admin.user.tokens_deduct',
      targetType: 'user',
      targetId: target.id,
      summary: `${isGrant ? 'Granted' : 'Deducted'} OSINT tokens for ${target.email}: ${sign} (${previous} → ${next})${noteSuffix}`,
    });

    return { user: buildUserRows(db).find((u) => u.id === target.id) };
  });

  if (outcome.error) {
    return res.status(outcome.status || 400).json({ error: outcome.error });
  }
  return res.json({ user: outcome.user });
});

app.get('/api/admin/orders', requireAuth, requireAdmin, (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const status = String(req.query.status || 'all').toLowerCase();
  const provider = String(req.query.provider || 'all').toLowerCase();

  let orders = buildOrderRows(readDb());
  if (q) {
    orders = orders.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(q) ||
        o.userEmail.toLowerCase().includes(q) ||
        o.userName.toLowerCase().includes(q) ||
        (o.items || []).some((i) => i.productName.toLowerCase().includes(q))
    );
  }
  if (['pending', 'paid', 'refunded', 'cancelled'].includes(status)) {
    orders = orders.filter((o) => o.status === status);
  }
  if (['sandbox', 'razorpay'].includes(provider)) {
    orders = orders.filter((o) => o.paymentProvider === provider);
  }
  return res.json({ orders });
});

app.patch('/api/admin/orders/:id', requireAuth, requireAdmin, async (req, res) => {
  const parsed = adminOrderPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid order update.' });
  }

  let newlyPaidOrder = null;
  let ownerUser = null;

  const updated = await mutateDb((db) => {
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) return null;
    const changes = [];
    if (typeof parsed.data.notes === 'string' && parsed.data.notes !== (order.notes || '')) {
      order.notes = parsed.data.notes;
      changes.push('updated staff notes');
    }
    if (parsed.data.status && parsed.data.status !== order.status) {
      const prev = order.status;
      order.status = parsed.data.status;
      order.updatedAt = new Date().toISOString();
      changes.push(`status ${prev} → ${parsed.data.status}`);

      if (parsed.data.status === 'paid' && (!order.licenses || order.licenses.length === 0)) {
        order.paidAt = order.paidAt || new Date().toISOString();
        order.licenses = createLicensesForItems(order.items);
        newlyPaidOrder = order;
        ownerUser = db.users.find((u) => u.id === order.userId) || {
          name: 'Customer',
          email: order.userEmail,
        };
      }
      if (
        (parsed.data.status === 'refunded' || parsed.data.status === 'cancelled') &&
        parsed.data.revokeLicenses !== false
      ) {
        for (const lic of order.licenses || []) {
          lic.status = 'revoked';
        }
        if (order.licenses?.length) changes.push('revoked licenses');
      }
    }
    if (changes.length > 0) {
      appendAudit(db, {
        actorEmail: req.user.email,
        action: 'admin.order.updated',
        targetType: 'order',
        targetId: order.orderNumber,
        summary: `Order ${order.orderNumber}: ${changes.join(', ')}`,
      });
    }
    return buildOrderRows(db).find((o) => o.id === order.id);
  });

  if (!updated) return res.status(404).json({ error: 'Order not found.' });
  if (newlyPaidOrder && ownerUser) {
    await sendOrderReceiptEmail({
      to: ownerUser.email,
      name: ownerUser.name,
      order: newlyPaidOrder,
    }).catch(() => {});
    notifyDiscordOrder({ order: newlyPaidOrder, user: ownerUser });
  }
  return res.json({ order: updated });
});

app.get('/api/admin/licenses', requireAuth, requireAdmin, (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const status = String(req.query.status || 'all').toLowerCase();

  let licenses = buildLicenseRows(readDb());
  if (q) {
    licenses = licenses.filter(
      (l) =>
        l.key.toLowerCase().includes(q) ||
        l.userEmail.toLowerCase().includes(q) ||
        l.productName.toLowerCase().includes(q) ||
        l.orderNumber.toLowerCase().includes(q)
    );
  }
  if (status === 'active' || status === 'revoked') {
    licenses = licenses.filter((l) => l.status === status);
  }
  return res.json({ licenses });
});

app.patch('/api/admin/licenses/:id', requireAuth, requireAdmin, async (req, res) => {
  const parsed = adminLicensePatchSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid license status.' });
  }

  const updated = await mutateDb((db) => {
    for (const order of db.orders) {
      const lic = (order.licenses || []).find((l) => l.id === req.params.id);
      if (lic) {
        const prev = lic.status;
        lic.status = parsed.data.status;
        appendAudit(db, {
          actorEmail: req.user.email,
          action: 'admin.license.updated',
          targetType: 'license',
          targetId: lic.key,
          summary: `License ${lic.key} (${order.orderNumber}): ${prev} → ${parsed.data.status}`,
        });
        return buildLicenseRows(db).find((r) => r.id === lic.id);
      }
    }
    return null;
  });

  if (!updated) return res.status(404).json({ error: 'License not found.' });
  return res.json({ license: updated });
});

app.get('/api/admin/audit', requireAuth, requireAdmin, (_req, res) => {
  const logs = [...(readDb().auditLogs || [])]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 120);
  return res.json({ logs });
});

app.get('/api/admin/export/:type', requireAuth, requireAdmin, (req, res) => {
  const type = String(req.params.type || '').toLowerCase();
  const db = readDb();
  let csv = '';
  let filename = '';

  if (type === 'users') {
    const rows = buildUserRows(db);
    csv = toCsv(
      ['ID', 'Name', 'Email', 'Role', 'Status', 'Provider', 'OSINT Tokens', 'Orders', 'Total Spent (INR)', 'Licenses', 'Joined At'],
      rows.map((u) => [
        u.id,
        u.name,
        u.email,
        u.role,
        u.status,
        u.oauthProvider || 'email',
        normalizeTokens(u.osintTokens),
        u.ordersCount,
        u.totalSpentInr,
        u.licensesCount,
        u.createdAt,
      ])
    );
    filename = 'arjunx-users.csv';
  } else if (type === 'orders') {
    const rows = buildOrderRows(db);
    csv = toCsv(
      ['Order Number', 'Customer', 'Email', 'Status', 'Provider', 'Total (INR)', 'Items', 'Licenses', 'Created At', 'Paid At', 'Notes'],
      rows.map((o) => [
        o.orderNumber,
        o.userName,
        o.userEmail,
        o.status,
        o.paymentProvider,
        o.totalInr,
        (o.items || []).map((i) => `${i.productName} (${i.planLabel}) x${i.quantity}`).join('; '),
        (o.licenses || []).map((l) => l.key).join('; '),
        o.createdAt,
        o.paidAt || '',
        o.notes || '',
      ])
    );
    filename = 'arjunx-orders.csv';
  } else if (type === 'licenses') {
    const rows = buildLicenseRows(db);
    csv = toCsv(
      ['Key', 'Status', 'Product', 'Plan', 'Order Number', 'Customer', 'Email', 'Issued At', 'Expires At'],
      rows.map((l) => [
        l.key,
        l.status,
        l.productName,
        l.planLabel,
        l.orderNumber,
        l.userName,
        l.userEmail,
        l.issuedAt,
        l.expiresAt || 'Lifetime',
      ])
    );
    filename = 'arjunx-licenses.csv';
  } else if (type === 'osint') {
    const rows = [...(db.osintLogs || [])].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    csv = toCsv(
      ['Time', 'User', 'Email', 'Plate', 'Vehicle', 'Owner', 'Status', 'HTTP Status', 'Tokens Charged', 'Remaining Balance', 'Cached', 'Latency (ms)', 'Note'],
      rows.map((l) => [
        l.createdAt,
        l.userName || '',
        l.userEmail || '',
        l.query || '',
        l.vehicleTitle || '',
        l.ownerName || '',
        l.status || '',
        l.httpStatus ?? '',
        l.tokensCharged ?? 0,
        l.remainingTokens ?? 0,
        l.cached ? 'yes' : 'no',
        l.latencyMs ?? '',
        l.note || '',
      ])
    );
    filename = 'arjunx-osint-logs.csv';
  } else if (type === 'token-requests') {
    const rows = [...(db.tokenRequests || [])].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    csv = toCsv(
      ['ID', 'User', 'Email', 'Requested Tokens', 'Granted Tokens', 'Status', 'Contact Handle', 'Note', 'Reminders', 'Last Reminded At', 'Resolved By', 'Resolved At', 'Created At'],
      rows.map((r) => [
        r.id,
        r.userName || '',
        r.userEmail || '',
        r.requestedTokens ?? 0,
        r.grantedTokens ?? '',
        r.status || '',
        r.contactHandle || '',
        r.note || '',
        r.reminderCount ?? 0,
        r.lastRemindedAt || '',
        r.resolvedBy || '',
        r.resolvedAt || '',
        r.createdAt || '',
      ])
    );
    filename = 'arjunx-token-requests.csv';
  } else {
    return res.status(400).json({ error: 'Invalid export type.' });
  }

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  return res.send(csv);
});

// 404 for unknown API paths
app.all('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Serve built Vite SPA in production
if (fs.existsSync(CONFIG.distDir)) {
  app.use(
    '/assets',
    express.static(path.join(CONFIG.distDir, 'assets'), {
      immutable: true,
      maxAge: '1y',
    })
  );
  app.use(express.static(CONFIG.distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(CONFIG.distDir, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res.json({
      service: 'ArjunXCorporation API',
      status: 'running',
      note: 'Run `npm run build` to serve the frontend from this server.',
    });
  });
}

// Global error guard
app.use((err, _req, res, _next) => {
  console.error('[server:error]', err);
  res.status(500).json({ error: 'Internal server error.' });
});

if (!CONFIG.isVercel) {
  app.listen(CONFIG.port, () => {
    console.log(
      `[ArjunXCorporation] API server listening on http://localhost:${CONFIG.port} ` +
        `(payments: ${hasRazorpay() ? 'razorpay' : 'sandbox'}, smtp: ${hasSmtp() ? 'enabled' : 'dev-console'})`
    );
  });
}

export default app;
