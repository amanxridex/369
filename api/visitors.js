import { getPool, ensureVisitorsTable, isAdminAuthenticated } from './db.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!isAdminAuthenticated(req)) {
    return res.status(401).json({ ok: false, error: 'Unauthorized' });
  }

  try {
    await ensureVisitorsTable();
    const db = getPool();

    const [rowsRes, statsRes] = await Promise.all([
      db.query(
        `SELECT id, ip, country, city, region, isp, connection_type, path, referrer, device, ist_time, created_at
         FROM visitors
         ORDER BY created_at DESC
         LIMIT 200`
      ),
      db.query(
        `SELECT
           COUNT(*)::int AS total,
           COUNT(DISTINCT ip)::int AS unique_ips,
           COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '24 hours')::int AS last_24h
         FROM visitors`
      ),
    ]);

    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({
      ok: true,
      stats: statsRes.rows[0] || { total: 0, unique_ips: 0, last_24h: 0 },
      visitors: rowsRes.rows,
    });
  } catch (err) {
    console.error('Visitors API error:', err);
    return res.status(500).json({ error: 'Failed to load visitors' });
  }
}
