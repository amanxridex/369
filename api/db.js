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
