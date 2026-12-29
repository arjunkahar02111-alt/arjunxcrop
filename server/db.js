import fs from 'node:fs/promises';
import path from 'node:path';
import { MongoClient } from 'mongodb';
import { CONFIG, hasMongoDb } from './config.js';

const DB_FILE = path.join(CONFIG.dataDir, 'arjunx-db.json');

export const DEFAULT_SITE_SETTINGS = {
  maintenanceMode: false,
  maintenanceMessage:
    'We are deploying a scheduled upgrade to improve speed and reliability. Back online shortly.',
  freeSignupTokens: 10,
  osintVehicleCost: 10,
  referralBonusTokens: 10,
  updatedBy: 'system',
  updatedAt: null,
};

const EMPTY_STATE = {
  version: 6,
  users: [],
  sessions: [],
  revokedSessionIds: [],
  carts: {},
  orders: [],
  passwordResets: [],
  auditLogs: [],
  osintLogs: [],
  tokenRequests: [],
  notifications: [],
  coupons: [],
  tickets: [],
  siteSettings: structuredClone(DEFAULT_SITE_SETTINGS),
};

let state = structuredClone(EMPTY_STATE);
let writeQueue = Promise.resolve();
let mongoReady = false;
let mongoLastSyncAt = 0;

function stripMongoId(doc) {
  if (!doc) return doc;
  const { _id, ...rest } = doc;
  return rest;
}

function getStorageMode() {
  if (hasMongoDb()) return 'mongodb';
  if (CONFIG.isVercel && !process.env.DATA_DIR) return 'ephemeral-tmp';
  return 'persistent-disk';
}

export function getActiveStorageMode() {
  return getStorageMode();
}

async function getMongoDb() {
  if (!globalThis.__arjunxMongoPromise) {
    const client = new MongoClient(CONFIG.mongo.uri, {
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 8000,
    });
    globalThis.__arjunxMongoPromise = client.connect().then(async (connected) => {
      const db = connected.db(CONFIG.mongo.dbName);
      // Create safe indexes once per warm container
      await Promise.all([
        db.collection('users').createIndex({ email: 1 }, { unique: true }).catch(() => {}),
        db.collection('sessions').createIndex({ tokenHash: 1 }, { unique: true }).catch(() => {}),
        db.collection('orders').createIndex({ orderNumber: 1 }, { unique: true }).catch(() => {}),
        db.collection('orders').createIndex({ userId: 1 }).catch(() => {}),
        db.collection('audit_logs').createIndex({ createdAt: -1 }).catch(() => {}),
        db.collection('osint_logs').createIndex({ createdAt: -1 }).catch(() => {}),
        db.collection('osint_logs').createIndex({ userId: 1 }).catch(() => {}),
        db.collection('token_requests').createIndex({ createdAt: -1 }).catch(() => {}),
        db.collection('token_requests').createIndex({ userId: 1 }).catch(() => {}),
        db.collection('notifications').createIndex({ createdAt: -1 }).catch(() => {}),
        db.collection('notifications').createIndex({ active: 1 }).catch(() => {}),
        db.collection('notifications').createIndex({ targetUserId: 1 }).catch(() => {}),
        db.collection('coupons').createIndex({ code: 1 }, { unique: true }).catch(() => {}),
        db.collection('tickets').createIndex({ createdAt: -1 }).catch(() => {}),
        db.collection('tickets').createIndex({ userId: 1 }).catch(() => {}),
      ]);
      return db;
    });
    globalThis.__arjunxMongoPromise.catch(() => {
      globalThis.__arjunxMongoPromise = null;
    });
  }
  return globalThis.__arjunxMongoPromise;
}

async function loadFromMongo() {
  const db = await getMongoDb();
  const [users, sessions, revoked, carts, orders, resets, auditLogs, osintLogs, tokenRequests, notifications, coupons, tickets, settingsDoc] = await Promise.all([
    db.collection('users').find({}).toArray(),
    db.collection('sessions').find({}).toArray(),
    db.collection('revoked_sessions').find({}).toArray(),
    db.collection('carts').find({}).toArray(),
    db.collection('orders').find({}).toArray(),
    db.collection('password_resets').find({}).toArray(),
    db.collection('audit_logs').find({}).sort({ createdAt: -1 }).limit(500).toArray(),
    db.collection('osint_logs').find({}).sort({ createdAt: -1 }).limit(500).toArray(),
    db.collection('token_requests').find({}).sort({ createdAt: -1 }).limit(300).toArray(),
    db.collection('notifications').find({}).sort({ createdAt: -1 }).limit(250).toArray(),
    db.collection('coupons').find({}).toArray(),
    db.collection('tickets').find({}).sort({ createdAt: -1 }).limit(300).toArray(),
    db.collection('site_settings').findOne({ _id: 'global' }),
  ]);

  const cartsMap = {};
  for (const c of carts) {
    cartsMap[String(c._id)] = Array.isArray(c.items) ? c.items : [];
  }

  state = {
    version: 6,
    users: users.map(stripMongoId),
    sessions: sessions.map(stripMongoId),
    revokedSessionIds: revoked.map((r) => String(r._id)),
    carts: cartsMap,
    orders: orders.map(stripMongoId),
    passwordResets: resets.map(stripMongoId),
    auditLogs: auditLogs.map(stripMongoId).reverse(),
    osintLogs: osintLogs.map(stripMongoId).reverse(),
    tokenRequests: tokenRequests.map(stripMongoId).reverse(),
    notifications: notifications.map(stripMongoId).reverse(),
    coupons: coupons.map(stripMongoId),
    tickets: tickets.map(stripMongoId).reverse(),
    siteSettings: settingsDoc
      ? { ...structuredClone(DEFAULT_SITE_SETTINGS), ...stripMongoId(settingsDoc) }
      : structuredClone(DEFAULT_SITE_SETTINGS),
  };
  mongoReady = true;
  mongoLastSyncAt = Date.now();
  pruneExpired();
  return state;
}

function snapshotIds(s) {
  return {
    users: new Set(s.users.map((u) => u.id)),
    sessions: new Set(s.sessions.map((x) => x.id)),
    revoked: new Set(s.revokedSessionIds),
    carts: new Set(Object.keys(s.carts)),
    orders: new Set(s.orders.map((o) => o.id)),
    resets: new Set(s.passwordResets.map((r) => r.id)),
    auditLogs: new Set(s.auditLogs.map((a) => a.id)),
    osintLogs: new Set((s.osintLogs || []).map((l) => l.id)),
    tokenRequests: new Set((s.tokenRequests || []).map((tr) => tr.id)),
    notifications: new Set((s.notifications || []).map((n) => n.id)),
    coupons: new Set((s.coupons || []).map((c) => c.id)),
    tickets: new Set((s.tickets || []).map((t) => t.id)),
  };
}

async function syncArrayDiff(col, nextItems, prevIdSet, getId) {
  const ops = [];
  const nextIds = new Set();

  for (const item of nextItems) {
    const id = getId(item);
    nextIds.add(id);
    ops.push({
      replaceOne: {
        filter: { _id: id },
        replacement: { _id: id, ...item },
        upsert: true,
      },
    });
  }

  const removedIds = [];
  for (const prevId of prevIdSet) {
    if (!nextIds.has(prevId)) removedIds.push(prevId);
  }
  if (removedIds.length > 0) {
    ops.push({
      deleteMany: { filter: { _id: { $in: removedIds } } },
    });
  }

  if (ops.length > 0) {
    await col.bulkWrite(ops, { ordered: false });
  }
}

async function flushDiffToMongo(prevIds) {
  const db = await getMongoDb();
  const tasks = [
    syncArrayDiff(db.collection('users'), state.users, prevIds.users, (u) => u.id),
    syncArrayDiff(db.collection('sessions'), state.sessions, prevIds.sessions, (x) => x.id),
    syncArrayDiff(
      db.collection('revoked_sessions'),
      state.revokedSessionIds.map((id) => ({ id })),
      prevIds.revoked,
      (r) => r.id
    ),
    syncArrayDiff(
      db.collection('carts'),
      Object.entries(state.carts).map(([userId, items]) => ({ userId, items })),
      prevIds.carts,
      (c) => c.userId
    ),
    syncArrayDiff(db.collection('orders'), state.orders, prevIds.orders, (o) => o.id),
    syncArrayDiff(db.collection('password_resets'), state.passwordResets, prevIds.resets, (r) => r.id),
    syncArrayDiff(db.collection('audit_logs'), state.auditLogs, prevIds.auditLogs, (a) => a.id),
    syncArrayDiff(db.collection('osint_logs'), state.osintLogs || [], prevIds.osintLogs, (l) => l.id),
    syncArrayDiff(
      db.collection('token_requests'),
      state.tokenRequests || [],
      prevIds.tokenRequests,
      (tr) => tr.id
    ),
    syncArrayDiff(
      db.collection('notifications'),
      state.notifications || [],
      prevIds.notifications,
      (n) => n.id
    ),
    syncArrayDiff(
      db.collection('coupons'),
      state.coupons || [],
      prevIds.coupons,
      (c) => c.id
    ),
    syncArrayDiff(
      db.collection('tickets'),
      state.tickets || [],
      prevIds.tickets,
      (t) => t.id
    ),
    db.collection('site_settings').replaceOne(
      { _id: 'global' },
      { _id: 'global', ...state.siteSettings },
      { upsert: true }
    ),
  ];
  await Promise.all(tasks);
  mongoLastSyncAt = Date.now();
}

async function ensureDir() {
  await fs.mkdir(CONFIG.dataDir, { recursive: true });
}

export async function initDb() {
  if (hasMongoDb()) {
    try {
      await loadFromMongo();
      console.log(`[db] Connected to MongoDB database "${CONFIG.mongo.dbName}"`);
      return state;
    } catch (err) {
      console.error('[db] MongoDB connection failed:', err.message);
      throw err;
    }
  }

  await ensureDir();
  try {
    const raw = await fs.readFile(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    state = {
      version: 6,
      users: Array.isArray(parsed.users) ? parsed.users : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      revokedSessionIds: Array.isArray(parsed.revokedSessionIds) ? parsed.revokedSessionIds : [],
      carts: parsed.carts && typeof parsed.carts === 'object' ? parsed.carts : {},
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      passwordResets: Array.isArray(parsed.passwordResets) ? parsed.passwordResets : [],
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
      osintLogs: Array.isArray(parsed.osintLogs) ? parsed.osintLogs : [],
      tokenRequests: Array.isArray(parsed.tokenRequests) ? parsed.tokenRequests : [],
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      coupons: Array.isArray(parsed.coupons) ? parsed.coupons : [],
      tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [],
      siteSettings:
        parsed.siteSettings && typeof parsed.siteSettings === 'object'
          ? { ...structuredClone(DEFAULT_SITE_SETTINGS), ...parsed.siteSettings }
          : structuredClone(DEFAULT_SITE_SETTINGS),
    };
  } catch (err) {
    if (err && err.code !== 'ENOENT') {
      console.error('[db] Failed to read existing DB, initializing fresh state:', err.message);
    }
    state = structuredClone(EMPTY_STATE);
    await persistFile();
  }
  pruneExpired();
  return state;
}

/** Reloads latest state from MongoDB Atlas so all serverless instances stay in sync. */
export async function syncDb({ force = false, maxAgeMs = 1500 } = {}) {
  if (!hasMongoDb()) return state;
  if (!force && mongoReady && Date.now() - mongoLastSyncAt < maxAgeMs) {
    return state;
  }
  return loadFromMongo();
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
  if (s.revokedSessionIds.length > 500) {
    s.revokedSessionIds = s.revokedSessionIds.slice(-500);
  }
  if (s.auditLogs.length > 500) {
    s.auditLogs = s.auditLogs.slice(-500);
  }
  if (!Array.isArray(s.osintLogs)) {
    s.osintLogs = [];
  }
  if (s.osintLogs.length > 500) {
    s.osintLogs = s.osintLogs.slice(-500);
  }
  if (!Array.isArray(s.tokenRequests)) {
    s.tokenRequests = [];
  }
  if (s.tokenRequests.length > 300) {
    s.tokenRequests = s.tokenRequests.slice(-300);
  }
  if (!Array.isArray(s.notifications)) {
    s.notifications = [];
  }
  if (s.notifications.length > 250) {
    s.notifications = s.notifications.slice(-250);
  }
  if (!Array.isArray(s.coupons)) {
    s.coupons = [];
  }
  if (!Array.isArray(s.tickets)) {
    s.tickets = [];
  }
  if (s.tickets.length > 300) {
    s.tickets = s.tickets.slice(-300);
  }
  if (!s.siteSettings || typeof s.siteSettings !== 'object') {
    s.siteSettings = structuredClone(DEFAULT_SITE_SETTINGS);
  }
}

async function persistFile() {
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
  if (hasMongoDb()) {
    const op = writeQueue.then(async () => {
      await loadFromMongo();
      const prevIds = snapshotIds(getState());
      const result = await fn(getState());
      pruneExpired();
      await flushDiffToMongo(prevIds);
      return result;
    });
    writeQueue = op.catch(() => {});
    return op;
  }

  const s = getState();
  pruneExpired();
  const result = await fn(s);
  await persistFile();
  return result;
}

export function readDb() {
  pruneExpired();
  return getState();
}
