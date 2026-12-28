import crypto from 'node:crypto';

export function randomId() {
  return crypto.randomUUID();
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, passwordHash: derived };
}

export function verifyPassword(password, salt, storedHash) {
  if (!salt || !storedHash) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(storedHash, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function safeCompare(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function createToken() {
  return crypto.randomBytes(32).toString('hex');
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function generateLicenseKey(prefix = 'AX') {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const groups = [];
  for (let g = 0; g < 4; g += 1) {
    let chunk = '';
    const bytes = crypto.randomBytes(4);
    for (let i = 0; i < 4; i += 1) {
      chunk += alphabet[bytes[i] % alphabet.length];
    }
    groups.push(chunk);
  }
  return `${prefix}-${groups.join('-')}`;
}

export function generateOrderNumber() {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `AX-${y}${m}${d}-${rand}`;
}

export function safeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status || 'active',
    oauthProvider: user.oauthProvider || null,
    createdAt: user.createdAt,
  };
}

/** Escapes CSV cell values and neutralizes spreadsheet formula injection. */
export function csvCell(value) {
  let str = value == null ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

export function toCsv(headers, rows) {
  const headerLine = headers.map((h) => csvCell(h)).join(',');
  const lines = rows.map((row) => row.map((cell) => csvCell(cell)).join(','));
  return [headerLine, ...lines].join('\r\n');
}

// Per-email brute-force login cooldown (mitigates rotating-IP credential stuffing)
const LOGIN_ATTEMPTS = new Map();
const MAX_FAILED_ATTEMPTS = 6;
const LOCKOUT_MS = 5 * 60 * 1000;

export function getLoginLockRemainingMs(email) {
  const key = String(email || '').trim().toLowerCase();
  const entry = LOGIN_ATTEMPTS.get(key);
  if (!entry) return 0;
  if (entry.lockedUntil && entry.lockedUntil > Date.now()) {
    return entry.lockedUntil - Date.now();
  }
  if (entry.lockedUntil && entry.lockedUntil <= Date.now()) {
    LOGIN_ATTEMPTS.delete(key);
  }
  return 0;
}

export function recordFailedLogin(email) {
  const key = String(email || '').trim().toLowerCase();
  const now = Date.now();
  const entry = LOGIN_ATTEMPTS.get(key) || { count: 0, lockedUntil: 0, lastAt: now };
  if (now - entry.lastAt > LOCKOUT_MS) {
    entry.count = 0;
  }
  entry.count += 1;
  entry.lastAt = now;
  if (entry.count >= MAX_FAILED_ATTEMPTS) {
    entry.lockedUntil = now + LOCKOUT_MS;
  }
  LOGIN_ATTEMPTS.set(key, entry);
  // Bound memory usage
  if (LOGIN_ATTEMPTS.size > 5000) {
    const oldest = LOGIN_ATTEMPTS.keys().next().value;
    if (oldest) LOGIN_ATTEMPTS.delete(oldest);
  }
}

export function clearFailedLogins(email) {
  LOGIN_ATTEMPTS.delete(String(email || '').trim().toLowerCase());
}
