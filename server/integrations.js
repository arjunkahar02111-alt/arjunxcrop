import { CONFIG, hasDiscordWebhook } from './config.js';
import { CURRENCY_RATES, formatInr } from './catalog.js';

const DISCORD_TTL_MS = 5 * 60 * 1000;
const FX_TTL_MS = 6 * 60 * 60 * 1000;

let discordCache = { data: null, expiresAt: 0 };
let fxCache = { data: null, expiresAt: 0 };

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
