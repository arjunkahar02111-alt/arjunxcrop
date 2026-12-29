import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function parseBool(value, fallback = false) {
  if (typeof value !== 'string') return fallback;
  const normalized = value.trim().toLowerCase();
  if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true;
  if (normalized === 'false' || normalized === '0' || normalized === 'no') return false;
  return fallback;
}

const isProd = process.env.NODE_ENV === 'production';
const isVercel = Boolean(process.env.VERCEL);
const cookieSecure =
  process.env.COOKIE_SECURE === 'true'
    ? true
    : process.env.COOKIE_SECURE === 'false'
      ? false
      : isProd || isVercel;

const DEFAULT_VEHICLE_OSINT_URL =
  'https://vehicle-paid-api.dohfyogisyidydydz.workers.dev/vehicle';
const envVehicleUrl = (process.env.OSINT_VEHICLE_API_URL || '').trim();
const resolvedVehicleUrl =
  !envVehicleUrl || /arjunxcybersec\.site\.je/i.test(envVehicleUrl)
    ? DEFAULT_VEHICLE_OSINT_URL
    : envVehicleUrl;

const isLegacyKeyedVehicleHost =
  resolvedVehicleUrl !== DEFAULT_VEHICLE_OSINT_URL &&
  Boolean((process.env.OSINT_VEHICLE_API_KEY || '').trim()) &&
  Boolean((process.env.OSINT_VEHICLE_API_TOKEN || '').trim());

export const CONFIG = {
  isProd,
  isVercel,
  port: Number.parseInt(process.env.PORT || '4000', 10) || 4000,
  rootDir: ROOT_DIR,
  distDir: path.join(ROOT_DIR, 'dist'),
  dataDir: process.env.DATA_DIR
    ? path.resolve(ROOT_DIR, process.env.DATA_DIR)
    : isVercel
      ? '/tmp/arjunx-data'
      : path.resolve(ROOT_DIR, './data'),
  allowedOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  appBaseUrl: (
    process.env.APP_BASE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : `http://localhost:${process.env.PORT || '4000'}`)
  ).replace(/\/+$/, ''),
  sessionCookieName: cookieSecure ? '__Host-ax_session' : 'ax_session',
  oauthStateCookieName: cookieSecure ? '__Host-ax_oauth_state' : 'ax_oauth_state',
  sessionTtlDays: Math.max(1, Number.parseInt(process.env.SESSION_TTL_DAYS || '7', 10) || 7),
  sessionRememberTtlDays: Math.max(1, Number.parseInt(process.env.SESSION_REMEMBER_TTL_DAYS || '30', 10) || 30),
  cookieSecure,
  adminEmail: (process.env.ADMIN_EMAIL || 'kahararjun537@gmail.com').trim().toLowerCase(),
  razorpayKeyId: (process.env.RAZORPAY_KEY_ID || '').trim(),
  razorpayKeySecret: (process.env.RAZORPAY_KEY_SECRET || '').trim(),
  smtp: {
    host: (process.env.SMTP_HOST || '').trim(),
    port: Number.parseInt(process.env.SMTP_PORT || '587', 10) || 587,
    secure: parseBool(process.env.SMTP_SECURE, false),
    user: (process.env.SMTP_USER || '').trim(),
    pass: process.env.SMTP_PASS || '',
    from: (process.env.SMTP_FROM || 'ArjunXCorporation <kahararjun537@gmail.com>').trim(),
  },
  oauth: {
    discordClientId: (process.env.DISCORD_CLIENT_ID || '').trim(),
    discordClientSecret: (process.env.DISCORD_CLIENT_SECRET || '').trim(),
    googleClientId: (process.env.GOOGLE_CLIENT_ID || '').trim(),
    googleClientSecret: (process.env.GOOGLE_CLIENT_SECRET || '').trim(),
  },
  discord: {
    inviteCode: (process.env.DISCORD_INVITE_CODE || '8JU9tYx7mN').trim().replace(/[^a-zA-Z0-9_-]/g, ''),
    webhookUrl: (process.env.DISCORD_WEBHOOK_URL || '').trim(),
  },
  mongo: {
    uri: (process.env.MONGODB_URI || '').trim(),
    dbName: (process.env.MONGODB_DB_NAME || 'arjunx').trim(),
  },
  osint: {
    vehicleApiUrl: resolvedVehicleUrl,
    vehicleApiKey: isLegacyKeyedVehicleHost ? (process.env.OSINT_VEHICLE_API_KEY || '').trim() : '',
    vehicleApiToken: isLegacyKeyedVehicleHost
      ? (process.env.OSINT_VEHICLE_API_TOKEN || '').trim()
      : '',
  },
};

export function hasVehicleOsint() {
  if (!CONFIG.osint.vehicleApiUrl || !/^https:\/\//.test(CONFIG.osint.vehicleApiUrl)) {
    return false;
  }
  return true;
}

export function hasMongoDb() {
  return Boolean(CONFIG.mongo.uri && /^mongodb(\+srv)?:\/\//.test(CONFIG.mongo.uri));
}

export function hasDiscordWebhook() {
  return Boolean(
    CONFIG.discord.webhookUrl &&
      /^https:\/\/(canary\.|ptb\.)?discord(app)?\.com\/api\/webhooks\//.test(CONFIG.discord.webhookUrl)
  );
}

export function hasRazorpay() {
  return Boolean(CONFIG.razorpayKeyId && CONFIG.razorpayKeySecret);
}

export function hasSmtp() {
  return Boolean(CONFIG.smtp.host && CONFIG.smtp.user && CONFIG.smtp.pass);
}

export function hasDiscordOAuth() {
  return Boolean(CONFIG.oauth.discordClientId && CONFIG.oauth.discordClientSecret);
}

export function hasGoogleOAuth() {
  return Boolean(CONFIG.oauth.googleClientId && CONFIG.oauth.googleClientSecret);
}
