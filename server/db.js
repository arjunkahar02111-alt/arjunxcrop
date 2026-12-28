import fs from 'node:fs/promises';
import path from 'node:path';
import { CONFIG } from './config.js';

const DB_FILE = path.join(CONFIG.dataDir, 'arjunx-db.json');

const EMPTY_STATE = {
  version: 2,
  users: [],
  sessions: [],
  revokedSessionIds: [],
  carts: {},
  orders: [],
  passwordResets: [],
  auditLogs: [],
};

let state = null;
let writeQueue = Promise.resolve();

async function ensureDir() {
  await fs.mkdir(CONFIG.dataDir, { recursive: true });
}

export async function initDb() {
  await ensureDir();
  try {
    const raw = await fs.readFile(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    state = {
      version: 2,
      users: Array.isArray(parsed.users) ? parsed.users : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      revokedSessionIds: Array.isArray(parsed.revokedSessionIds) ? parsed.revokedSessionIds : [],
      carts: parsed.carts && typeof parsed.carts === 'object' ? parsed.carts : {},
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      passwordResets: Array.isArray(parsed.passwordResets) ? parsed.passwordResets : [],
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
    };
  } catch (err) {
    if (err && err.code !== 'ENOENT') {
      console.error('[db] Failed to read existing DB, initializing fresh state:', err.message);
    }
    state = structuredClone(EMPTY_STATE);
    await persist();
  }
  pruneExpired();
  return state;
}

function getState() {
  if (!state) {
    throw new Error('Database not initialized. Call initDb() first.');
  }
  return state;
}

function pruneExpired() {
  const s = getState();
  const now = Date.now();
  s.sessions = s.sessions.filter((sess) => new Date(sess.expiresAt).getTime() > now);
  s.passwordResets = s.passwordResets.filter(
    (rec) => !rec.usedAt && new Date(rec.expiresAt).getTime() > now
  );
  if (s.auditLogs.length > 500) {
    s.auditLogs = s.auditLogs.slice(-500);
  }
}

async function persist() {
  const snapshot = JSON.stringify(getState(), null, 2);
  const tmpFile = `${DB_FILE}.${process.pid}.${Date.now()}.tmp`;
  writeQueue = writeQueue.then(async () => {
    await ensureDir();
    await fs.writeFile(tmpFile, snapshot, 'utf8');
    await fs.rename(tmpFile, DB_FILE);
  });
  return writeQueue;
}

export async function mutateDb(fn) {
  const s = getState();
  pruneExpired();
  const result = await fn(s);
  await persist();
  return result;
}

export function readDb() {
  pruneExpired();
  return getState();
}
