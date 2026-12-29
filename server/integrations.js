import { CONFIG, hasDiscordWebhook, hasVehicleOsint } from './config.js';
import { CURRENCY_RATES, formatInr } from './catalog.js';

const DISCORD_TTL_MS = 5 * 60 * 1000;
const FX_TTL_MS = 6 * 60 * 60 * 1000;
const VEHICLE_CACHE_TTL_MS = 2 * 60 * 1000;
const VEHICLE_CACHE_MAX = 100;
const VEHICLE_IMG_TTL_MS = 24 * 60 * 60 * 1000;
const VEHICLE_IMG_CACHE_MAX = 250;

let discordCache = { data: null, expiresAt: 0 };
let fxCache = { data: null, expiresAt: 0 };
const vehicleCache = new Map();
const vehicleImageCache = new Map();

function buildFallbackRates() {
  const rates = {};
  for (const [code, info] of Object.entries(CURRENCY_RATES)) {
    rates[code] = info.rateFromInr;
  }
  return rates;
}

/**
 * Fetches live member & online counts from Discord's public invite endpoint.
 * Cached in memory for 5 minutes to stay well within rate limits.
 */
export async function fetchDiscordCommunity() {
  const now = Date.now();
  if (discordCache.data && discordCache.expiresAt > now) {
    return discordCache.data;
  }

  const code = CONFIG.discord.inviteCode;
  const fallback = {
    ok: false,
    inviteUrl: `https://discord.gg/${code}`,
    name: null,
    iconUrl: null,
    memberCount: null,
    onlineCount: null,
  };

  if (!code) return fallback;

  try {
    const res = await fetch(`https://discord.com/api/v9/invites/${encodeURIComponent(code)}?with_counts=true`, {
      signal: AbortSignal.timeout(4500),
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return fallback;

    const json = await res.json();
    const guildId = json?.guild?.id;
    const iconHash = json?.guild?.icon;
    const iconUrl =
      guildId && iconHash
        ? `https://cdn.discordapp.com/icons/${encodeURIComponent(guildId)}/${encodeURIComponent(iconHash)}.webp?size=128`
        : null;

    const payload = {
      ok: true,
      inviteUrl: `https://discord.gg/${code}`,
      name: typeof json?.guild?.name === 'string' ? json.guild.name : null,
      iconUrl,
      memberCount:
        typeof json?.approximate_member_count === 'number' ? json.approximate_member_count : null,
      onlineCount:
        typeof json?.approximate_presence_count === 'number' ? json.approximate_presence_count : null,
    };

    discordCache = { data: payload, expiresAt: now + DISCORD_TTL_MS };
    return payload;
  } catch {
    return fallback;
  }
}

/**
 * Fetches live INR conversion rates from open.er-api.com (no API key required).
 * Filtered strictly to supported storefront currencies and cached for 6 hours.
 */
export async function fetchLiveFxRates() {
  const now = Date.now();
  if (fxCache.data && fxCache.expiresAt > now) {
    return fxCache.data;
  }

  const fallback = {
    ok: false,
    source: 'fallback',
    updatedAt: null,
    rates: buildFallbackRates(),
  };

  try {
    const res = await fetch('https://open.er-api.com/v6/latest/INR', {
      signal: AbortSignal.timeout(4500),
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return fallback;

    const json = await res.json();
    if (json?.result !== 'success' || !json?.rates || typeof json.rates !== 'object') {
      return fallback;
    }

    const rates = buildFallbackRates();
    for (const code of Object.keys(CURRENCY_RATES)) {
      const val = json.rates[code];
      if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
        rates[code] = val;
      }
    }
    rates.INR = 1;

    const payload = {
      ok: true,
      source: 'live',
      updatedAt: typeof json.time_last_update_utc === 'string' ? json.time_last_update_utc : null,
      rates,
    };

    fxCache = { data: payload, expiresAt: now + FX_TTL_MS };
    return payload;
  } catch {
    return fallback;
  }
}

async function postWebhook(embed) {
  if (!hasDiscordWebhook()) return;
  try {
    await fetch(CONFIG.discord.webhookUrl, {
      method: 'POST',
      signal: AbortSignal.timeout(4500),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'ArjunXCorporation',
        embeds: [embed],
      }),
    });
  } catch (err) {
    console.warn('[discord:webhook] Delivery failed:', err?.message || err);
  }
}

export function notifyDiscordSignup(user) {
  void postWebhook({
    title: 'New Account Created',
    color: 0xef4444,
    fields: [
      { name: 'Name', value: String(user.name || 'User').slice(0, 80), inline: true },
      { name: 'Email', value: String(user.email || '').slice(0, 120), inline: true },
      { name: 'Provider', value: user.oauthProvider || 'Email', inline: true },
    ],
    timestamp: new Date().toISOString(),
  });
}

export function notifyDiscordOrder({ order, user }) {
  const itemLines = order.items
    .map((item) => `• ${item.productName} (${item.planLabel}) × ${item.quantity}`)
    .join('\n')
    .slice(0, 900);

  void postWebhook({
    title: `Order Paid — ${order.orderNumber}`,
    color: 0xdc2626,
    fields: [
      { name: 'Customer', value: `${user.name} (${user.email})`.slice(0, 160), inline: false },
      { name: 'Total', value: formatInr(order.totalInr), inline: true },
      { name: 'Payment', value: String(order.paymentProvider), inline: true },
      { name: 'Licenses Issued', value: String(order.licenses?.length || 0), inline: true },
      { name: 'Items', value: itemLines || '—', inline: false },
    ],
    timestamp: new Date().toISOString(),
  });
}

export function notifyDiscordTokenRequest({ request, user, isReminder = false }) {
  const fields = [
    { name: 'User', value: `${user.name} (${user.email})`.slice(0, 160), inline: false },
    { name: 'Requested Pack', value: `${request.requestedTokens} OSINT Tokens`, inline: true },
    {
      name: 'Contact',
      value: request.contactHandle ? String(request.contactHandle).slice(0, 80) : 'Not provided',
      inline: true,
    },
  ];
  if (request.note) {
    fields.push({ name: 'Message', value: String(request.note).slice(0, 400), inline: false });
  }
  if (isReminder) {
    fields.push({
      name: 'Reminder #',
      value: String(request.reminderCount || 1),
      inline: true,
    });
  }

  void postWebhook({
    title: isReminder
      ? `Reminder: Token Request — ${request.requestedTokens} Tokens`
      : `New OSINT Token Request — ${request.requestedTokens} Tokens`,
    color: isReminder ? 0xf59e0b : 0xef4444,
    fields,
    timestamp: new Date().toISOString(),
  });
}

/**
 * Proxies authorized vehicle registration lookups through server-side env vars.
 * Never exposes upstream endpoint URL, api_key, or token to clients or error messages.
 */
export async function lookupVehicleOsint(rawNumber) {
  if (!hasVehicleOsint()) {
    return {
      ok: false,
      status: 503,
      code: 'OSINT_NOT_CONFIGURED',
      error: 'Vehicle lookup service is awaiting server configuration.',
    };
  }

  const normalized = String(rawNumber || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');

  if (!/^[A-Z0-9]{5,15}$/.test(normalized)) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_VEHICLE_NUMBER',
      error: 'Enter a valid alphanumeric vehicle registration number (5–15 characters).',
    };
  }

  const now = Date.now();
  const cached = vehicleCache.get(normalized);
  if (cached && cached.expiresAt > now) {
    return {
      ok: true,
      query: normalized,
      cached: true,
      fetchedAt: cached.fetchedAt,
      data: cached.data,
    };
  }

  let targetUrl;
  try {
    targetUrl = new URL(CONFIG.osint.vehicleApiUrl);
  } catch {
    return {
      ok: false,
      status: 503,
      code: 'OSINT_NOT_CONFIGURED',
      error: 'Vehicle lookup endpoint URL is misconfigured.',
    };
  }

  // Support both direct `?vnum=` Workers endpoints and optional legacy keyed endpoints.
  const useKeyedMode = Boolean(CONFIG.osint.vehicleApiKey && CONFIG.osint.vehicleApiToken);
  if (useKeyedMode) {
    targetUrl.searchParams.set('api_key', CONFIG.osint.vehicleApiKey);
    targetUrl.searchParams.set('token', CONFIG.osint.vehicleApiToken);
    targetUrl.searchParams.set('number', normalized);
  } else {
    targetUrl.searchParams.set('vnum', normalized);
  }

  const startedAt = Date.now();
  try {
    const res = await fetch(targetUrl.toString(), {
      method: 'GET',
      signal: AbortSignal.timeout(12000),
      headers: {
        Accept: 'application/json, text/plain;q=0.9',
        'User-Agent': 'ArjunXCorporation-OSINT-Proxy/1.0',
      },
    });
    const latencyMs = Date.now() - startedAt;

    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    const rawText = await res.text().catch(() => '');
    const trimmedText = rawText.trim();

    // Detect HTML pages or JavaScript anti-bot/browser-check challenges (e.g. InfinityFree/ByetHost).
    // Never bypass browser verification challenges, never leak raw HTML/URLs to clients,
    // and never charge user tokens when upstream returns a challenge page instead of data.
    const looksLikeHtmlOrChallenge =
      contentType.includes('text/html') ||
      /^<!doctype\s+html/i.test(trimmedText) ||
      /^<html\b/i.test(trimmedText) ||
      (/<script\b/i.test(trimmedText) &&
        (/__test=/i.test(trimmedText) ||
          /slowaes/i.test(trimmedText) ||
          /requires?\s+javascript/i.test(trimmedText) ||
          /enable\s+javascript/i.test(trimmedText)));

    if (looksLikeHtmlOrChallenge) {
      return {
        ok: false,
        status: 502,
        code: 'OSINT_CHALLENGE_BLOCKED',
        error:
          'The configured upstream lookup provider returned a browser verification page instead of API data. Configure a direct API host without forced browser checks. No tokens were charged.',
      };
    }

    let parsed = null;
    if (trimmedText) {
      try {
        parsed = JSON.parse(trimmedText);
      } catch {
        parsed = { raw: trimmedText.slice(0, 8000) };
      }
    }

    if (!res.ok) {
      return {
        ok: false,
        status: res.status === 404 ? 404 : 502,
        code: 'OSINT_UPSTREAM_ERROR',
        error:
          res.status === 404
            ? 'No public record found for that registration number.'
            : 'Upstream lookup service returned an error. Please try again shortly.',
      };
    }

    if (!parsed || (typeof parsed === 'object' && Object.keys(parsed).length === 0)) {
      return {
        ok: false,
        status: 404,
        code: 'OSINT_NO_RECORD',
        error: 'No record returned for that registration number.',
      };
    }

    // CRITICAL: Keep the full record whenever `car_info` exists — e.g. two-wheelers return
    // `data.success: false` with "Insurance purchase only allowed for private cars." alongside
    // the complete valid vehicle, owner, and policy dossier.
    const hasCarInfo = Boolean(
      parsed &&
        typeof parsed === 'object' &&
        parsed.data &&
        typeof parsed.data === 'object' &&
        parsed.data.car_info &&
        typeof parsed.data.car_info === 'object'
    );

    if (
      !hasCarInfo &&
      parsed &&
      typeof parsed === 'object' &&
      (parsed.status === 'error' ||
        parsed.data === null ||
        parsed.data?.success === false)
    ) {
      return {
        ok: false,
        status: 404,
        code: 'OSINT_NO_RECORD',
        latencyMs,
        error:
          typeof parsed.data?.message === 'string'
            ? parsed.data.message
            : typeof parsed.message === 'string'
              ? parsed.message
              : 'No vehicle record found for that registration number.',
      };
    }

    // Sanitize only internal upstream secrets/identifiers; keep every real vehicle field intact.
    let sanitizedData = parsed;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const clone = { ...parsed };
      delete clone.developer;
      if (clone.data && typeof clone.data === 'object') {
        const inner = { ...clone.data };
        delete inner.ACDAM;
        delete inner.assigned_to_id;
        delete inner.lead_flow_type;
        if (inner.car_info && typeof inner.car_info === 'object') {
          const car = { ...inner.car_info };
          delete car._tf_vehicle_id;
          delete car._tf_product_code;
          inner.car_info = car;
        }
        clone.data = inner;
      }
      sanitizedData = clone;
    }

    const fetchedAt = new Date().toISOString();
    if (vehicleCache.size >= VEHICLE_CACHE_MAX) {
      const oldestKey = vehicleCache.keys().next().value;
      if (oldestKey) vehicleCache.delete(oldestKey);
    }
    vehicleCache.set(normalized, {
      data: sanitizedData,
      fetchedAt,
      expiresAt: now + VEHICLE_CACHE_TTL_MS,
    });

    return {
      ok: true,
      query: normalized,
      cached: Boolean(parsed.source === 'kv_cache'),
      fetchedAt,
      latencyMs,
      data: sanitizedData,
    };
  } catch (err) {
    const timedOut = err?.name === 'TimeoutError' || err?.name === 'AbortError';
    return {
      ok: false,
      status: timedOut ? 504 : 502,
      code: timedOut ? 'OSINT_TIMEOUT' : 'OSINT_UPSTREAM_ERROR',
      latencyMs: Date.now() - startedAt,
      error: timedOut
        ? 'Upstream lookup timed out. Please retry in a moment.'
        : 'Unable to reach the vehicle lookup provider right now.',
    };
  }
}

/**
 * Lightweight admin-only health probe for the configured Vehicle OSINT API.
 * Never exposes query credentials or full secret URLs.
 */
export async function checkVehicleOsintHealth() {
  const checkedAt = new Date().toISOString();
  if (!hasVehicleOsint()) {
    return {
      ok: false,
      status: 'unconfigured',
      host: null,
      httpStatus: null,
      latencyMs: null,
      hasJson: false,
      checkedAt,
      error: 'Vehicle OSINT endpoint URL is not configured.',
    };
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(CONFIG.osint.vehicleApiUrl);
  } catch {
    return {
      ok: false,
      status: 'invalid_url',
      host: null,
      httpStatus: null,
      latencyMs: null,
      hasJson: false,
      checkedAt,
      error: 'Configured endpoint URL is invalid.',
    };
  }

  const probeUrl = new URL(parsedUrl.toString());
  const useKeyedMode = Boolean(CONFIG.osint.vehicleApiKey && CONFIG.osint.vehicleApiToken);
  if (useKeyedMode) {
    probeUrl.searchParams.set('api_key', CONFIG.osint.vehicleApiKey);
    probeUrl.searchParams.set('token', CONFIG.osint.vehicleApiToken);
    probeUrl.searchParams.set('number', 'UP26R3009');
  } else {
    probeUrl.searchParams.set('vnum', 'UP26R3009');
  }

  const startedAt = Date.now();
  try {
    const res = await fetch(probeUrl.toString(), {
      method: 'GET',
      signal: AbortSignal.timeout(8000),
      headers: {
        Accept: 'application/json',
        'User-Agent': 'ArjunXCorporation-HealthCheck/1.0',
      },
    });
    const latencyMs = Date.now() - startedAt;
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    const text = await res.text().catch(() => '');
    const isHtml = contentType.includes('text/html') || /^<!doctype\s+html/i.test(text.trim());
    let hasJson = false;
    let hasCarInfo = false;
    if (!isHtml && text.trim()) {
      try {
        const json = JSON.parse(text);
        hasJson = Boolean(json && typeof json === 'object');
        hasCarInfo = Boolean(json?.data?.car_info);
      } catch {
        hasJson = false;
      }
    }

    if (isHtml) {
      return {
        ok: false,
        status: 'blocked',
        host: parsedUrl.host,
        httpStatus: res.status,
        latencyMs,
        hasJson: false,
        hasCarInfo: false,
        checkedAt,
        error: 'Upstream returned an HTML/browser-check page instead of JSON.',
      };
    }

    return {
      ok: res.ok && hasJson,
      status: res.ok && hasJson ? 'online' : 'degraded',
      host: parsedUrl.host,
      httpStatus: res.status,
      latencyMs,
      hasJson,
      hasCarInfo,
      checkedAt,
      error: res.ok && hasJson ? null : `HTTP ${res.status} received from upstream.`,
    };
  } catch (err) {
    return {
      ok: false,
      status: err?.name === 'TimeoutError' ? 'timeout' : 'offline',
      host: parsedUrl.host,
      httpStatus: null,
      latencyMs: Date.now() - startedAt,
      hasJson: false,
      hasCarInfo: false,
      checkedAt,
      error: err?.name === 'TimeoutError' ? 'Upstream probe timed out (8s).' : 'Upstream host unreachable.',
    };
  }
}

/**
 * Fetches a high-resolution (up to 960px) public reference photo for a vehicle make/model
 * using Wikipedia's free keyless MediaWiki API. Cached for 24 hours.
 */
export async function fetchVehicleModelImage(rawMake, rawModel) {
  const make = String(rawMake || '').trim().replace(/\s+/g, ' ').slice(0, 40);
  const model = String(rawModel || '').trim().replace(/\s+/g, ' ').slice(0, 50);
  const query = [make, model].filter(Boolean).join(' ').trim();

  if (!query || query.length < 2) {
    return { ok: false, imageUrl: null, title: null, pageUrl: null, source: null };
  }

  const cacheKey = query.toLowerCase();
  const now = Date.now();
  const cached = vehicleImageCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  const fallback = { ok: false, imageUrl: null, title: null, pageUrl: null, source: null };
  const makeToken = make.toLowerCase().split(/\s+/)[0] || '';
  const modelToken = model.toLowerCase().split(/\s+/)[0] || '';

  try {
    const apiUrl = new URL('https://en.wikipedia.org/w/api.php');
    apiUrl.searchParams.set('action', 'query');
    apiUrl.searchParams.set('generator', 'search');
    apiUrl.searchParams.set('gsrsearch', query);
    apiUrl.searchParams.set('gsrlimit', '5');
    apiUrl.searchParams.set('prop', 'pageimages|info');
    apiUrl.searchParams.set('piprop', 'thumbnail');
    apiUrl.searchParams.set('pithumbsize', '960');
    apiUrl.searchParams.set('inprop', 'url');
    apiUrl.searchParams.set('format', 'json');

    const res = await fetch(apiUrl.toString(), {
      signal: AbortSignal.timeout(6000),
      headers: {
        Accept: 'application/json',
        'User-Agent': 'ArjunXCorporation/1.0 (https://arjunxcrop-lake.vercel.app; kahararjun537@gmail.com)',
      },
    });
    if (!res.ok) return fallback;

    const json = await res.json().catch(() => null);
    const pages = Object.values(json?.query?.pages || {}).sort(
      (a, b) => (a?.index ?? 99) - (b?.index ?? 99)
    );

    const candidate = pages.find((p) => {
      const thumb = p?.thumbnail?.source;
      const w = Number(p?.thumbnail?.width || 0);
      if (!thumb || typeof thumb !== 'string' || !/^https:\/\//.test(thumb)) return false;
      if (w > 0 && w < 240) return false;
      const t = String(p?.title || '').toLowerCase();
      // Ensure matched article actually corresponds to the vehicle make or model
      if (makeToken && modelToken) return t.includes(modelToken) || t.includes(makeToken);
      return true;
    });

    const payload = candidate
      ? {
          ok: true,
          imageUrl: candidate.thumbnail.source,
          title: typeof candidate.title === 'string' ? candidate.title : query,
          pageUrl:
            typeof candidate.fullurl === 'string' && /^https:\/\//.test(candidate.fullurl)
              ? candidate.fullurl
              : null,
          source: 'wikimedia',
        }
      : fallback;

    if (vehicleImageCache.size >= VEHICLE_IMG_CACHE_MAX) {
      const oldestKey = vehicleImageCache.keys().next().value;
      if (oldestKey) vehicleImageCache.delete(oldestKey);
    }
    vehicleImageCache.set(cacheKey, { data: payload, expiresAt: now + VEHICLE_IMG_TTL_MS });
    return payload;
  } catch {
    return fallback;
  }
}
