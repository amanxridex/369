import crypto from 'crypto';
import pg from 'pg';

const { Pool } = pg;

let pool;

export function getPool() {
  if (!pool) {
    const connectionString =
      process.env.DATABASE_URL_POOLED ||
      process.env.POSTGRES_URL ||
      process.env.PRISMA_DATABASE_URL;

    if (!connectionString) {
      throw new Error('Missing database connection string');
    }

    pool = new Pool({
      connectionString,
      ssl: { rejectUnauthorized: false },
      max: 5,
    });
  }
  return pool;
}

export async function ensureVisitorsTable() {
  const db = getPool();
  await db.query(`
    CREATE TABLE IF NOT EXISTS visitors (
      id SERIAL PRIMARY KEY,
      ip TEXT,
      country TEXT,
      city TEXT,
      region TEXT,
      isp TEXT,
      connection_type TEXT,
      path TEXT,
      referrer TEXT,
      user_agent TEXT,
      device TEXT,
      ist_time TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);
}

export async function ensureGhostLeadsTable() {
  const db = getPool();
  await db.query(`
    CREATE TABLE IF NOT EXISTS ghost_leads (
      id SERIAL PRIMARY KEY,
      session_id TEXT UNIQUE NOT NULL,
      ip TEXT,
      country TEXT,
      city TEXT,
      ist_time TEXT,
      step INT DEFAULT 1,
      name TEXT,
      country_code TEXT,
      phone TEXT,
      email TEXT,
      company TEXT,
      services TEXT,
      build_items TEXT,
      crazy_idea TEXT,
      timeline TEXT,
      budget TEXT,
      status TEXT DEFAULT 'ghost',
      updated_at TIMESTAMPTZ DEFAULT NOW(),
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export async function ensureAdminConfigTable() {
  const db = getPool();
  await db.query(`
    CREATE TABLE IF NOT EXISTS admin_config (
      id SERIAL PRIMARY KEY,
      key TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  const existing = await db.query(`SELECT id FROM admin_config WHERE key = 'admin_password' LIMIT 1`);
  if (existing.rows.length === 0) {
    const initialHash = hashPassword(process.env.ADMIN_INITIAL_PASSWORD || 'fouraman46');
    await db.query(
      `INSERT INTO admin_config (key, password_hash) VALUES ('admin_password', $1) ON CONFLICT (key) DO NOTHING`,
      [initialHash]
    );
  }
}

function getSessionSecret() {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.DATABASE_URL_POOLED ||
    process.env.PRISMA_DATABASE_URL ||
    'four46-admin-secret'
  );
}

export function createSessionToken() {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 30; // 30 days
  const payload = String(exp);
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token) {
  if (!token || !token.includes('.')) return false;
  const [payload, sig] = token.split('.');
  const exp = Number(payload);
  if (!Number.isFinite(exp) || Date.now() > exp) return false;
  const expectedSig = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('hex');
  const sigBuf = Buffer.from(sig, 'hex');
  const expBuf = Buffer.from(expectedSig, 'hex');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export function parseCookies(req) {
  const header = req.headers.cookie || '';
  const out = {};
  header.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > -1) {
      const k = part.slice(0, idx).trim();
      const v = decodeURIComponent(part.slice(idx + 1).trim());
      out[k] = v;
    }
  });
  return out;
}

export function isAdminAuthenticated(req) {
  const cookies = parseCookies(req);
  return verifySessionToken(cookies.four46_admin_session);
}
