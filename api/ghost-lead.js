import { getPool, ensureGhostLeadsTable, isAdminAuthenticated } from './db.js';

function getClientIp(req) {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.length > 0) {
    return xff.split(',')[0].trim();
  }
  return req.headers['x-real-ip'] || req.socket?.remoteAddress || 'Unknown';
}

function formatIstTime() {
  return (
    new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }).format(new Date()) + ' IST'
  );
}

export default async function handler(req, res) {
  if (req.method === 'GET') {
    if (!isAdminAuthenticated(req)) {
      return res.status(401).json({ ok: false, error: 'Unauthorized' });
    }
    try {
      await ensureGhostLeadsTable();
      const db = getPool();
      const [rowsRes, statsRes] = await Promise.all([
        db.query(
          `SELECT id, session_id, ip, country, city, ist_time, step, name, country_code, phone, email, company,
                  services, build_items, crazy_idea, timeline, budget, status, updated_at, created_at
           FROM ghost_leads
           ORDER BY updated_at DESC
           LIMIT 200`
        ),
        db.query(
          `SELECT
             COUNT(*)::int AS total,
             COUNT(*) FILTER (WHERE status = 'ghost')::int AS ghosts,
             COUNT(*) FILTER (WHERE status = 'submitted')::int AS submitted
           FROM ghost_leads`
        ),
      ]);
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).json({
        ok: true,
        stats: statsRes.rows[0] || { total: 0, ghosts: 0, submitted: 0 },
        leads: rowsRes.rows,
      });
    } catch (err) {
      console.error('Ghost leads GET error:', err);
      return res.status(500).json({ error: 'Failed to load ghost leads' });
    }
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const sessionId = String(body.sessionId || '').trim().slice(0, 100);
    if (!sessionId) {
      return res.status(400).json({ error: 'Missing sessionId' });
    }

    const name = String(body.name || '').trim();
    const countryCode = String(body.countryCode || '+91').trim();
    const phone = String(body.phone || '').trim();
    const email = String(body.email || '').trim();
    const company = String(body.company || '').trim();
    const services = Array.isArray(body.services) ? body.services.join(', ') : String(body.services || '');
    const buildItems = Array.isArray(body.buildItems) ? body.buildItems.join(', ') : String(body.buildItems || '');
    const crazyIdea = String(body.crazyIdea || '').trim();
    const timeline = String(body.timeline || '').trim();
    const budget = String(body.budget || '').trim();
    const step = Number(body.step || 1);
    const status = body.status === 'submitted' ? 'submitted' : 'ghost';

    // Only store if at least one meaningful field was filled
    const hasAnyData = Boolean(
      name || phone || email || company || services || buildItems || crazyIdea || timeline || budget
    );
    if (!hasAnyData) {
      return res.status(200).json({ ok: true, skipped: true });
    }

    const ip = getClientIp(req);
    const country = String(req.headers['x-vercel-ip-country'] || 'Unknown');
    const city = decodeURIComponent(String(req.headers['x-vercel-ip-city'] || 'Unknown'));
    const istTime = formatIstTime();

    await ensureGhostLeadsTable();
    const db = getPool();
    await db.query(
      `INSERT INTO ghost_leads (
         session_id, ip, country, city, ist_time, step,
         name, country_code, phone, email, company,
         services, build_items, crazy_idea, timeline, budget, status, updated_at
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,NOW())
       ON CONFLICT (session_id) DO UPDATE SET
         ip = EXCLUDED.ip,
         country = COALESCE(NULLIF(EXCLUDED.country, 'Unknown'), ghost_leads.country),
         city = COALESCE(NULLIF(EXCLUDED.city, 'Unknown'), ghost_leads.city),
         ist_time = EXCLUDED.ist_time,
         step = GREATEST(ghost_leads.step, EXCLUDED.step),
         name = COALESCE(NULLIF(EXCLUDED.name, ''), ghost_leads.name),
         country_code = COALESCE(NULLIF(EXCLUDED.country_code, ''), ghost_leads.country_code),
         phone = COALESCE(NULLIF(EXCLUDED.phone, ''), ghost_leads.phone),
         email = COALESCE(NULLIF(EXCLUDED.email, ''), ghost_leads.email),
         company = COALESCE(NULLIF(EXCLUDED.company, ''), ghost_leads.company),
         services = COALESCE(NULLIF(EXCLUDED.services, ''), ghost_leads.services),
         build_items = COALESCE(NULLIF(EXCLUDED.build_items, ''), ghost_leads.build_items),
         crazy_idea = COALESCE(NULLIF(EXCLUDED.crazy_idea, ''), ghost_leads.crazy_idea),
         timeline = COALESCE(NULLIF(EXCLUDED.timeline, ''), ghost_leads.timeline),
         budget = COALESCE(NULLIF(EXCLUDED.budget, ''), ghost_leads.budget),
         status = CASE WHEN ghost_leads.status = 'submitted' THEN 'submitted' ELSE EXCLUDED.status END,
         updated_at = NOW()`,
      [
        sessionId,
        ip,
        country,
        city,
        istTime,
        step,
        name,
        countryCode,
        phone,
        email,
        company,
        services,
        buildItems,
        crazyIdea,
        timeline,
        budget,
        status,
      ]
    );

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Ghost lead POST error:', err);
    return res.status(500).json({ error: 'Failed to capture ghost lead' });
  }
}
