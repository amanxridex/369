import {
  getPool,
  ensureAdminConfigTable,
  verifyPassword,
  createSessionToken,
  isAdminAuthenticated,
} from './db.js';

export default async function handler(req, res) {
  if (req.method === 'GET') {
    return res.status(200).json({ authenticated: isAdminAuthenticated(req) });
  }

  if (req.method === 'DELETE') {
    res.setHeader(
      'Set-Cookie',
      'four46_admin_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0'
    );
    return res.status(200).json({ ok: true });
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST, DELETE');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const password = String(body.password || '');
    if (!password) {
      return res.status(400).json({ error: 'Password is required' });
    }

    await ensureAdminConfigTable();
    const db = getPool();
    const result = await db.query(
      `SELECT password_hash FROM admin_config WHERE key = 'admin_password' LIMIT 1`
    );

    const row = result.rows[0];
    if (!row || !verifyPassword(password, row.password_hash)) {
      return res.status(401).json({ error: 'Incorrect password' });
    }

    const token = createSessionToken();
    const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
    const cookieParts = [
      `four46_admin_session=${encodeURIComponent(token)}`,
      'Path=/',
      'HttpOnly',
      'SameSite=Lax',
      `Max-Age=${60 * 60 * 24 * 30}`,
      isProd ? 'Secure' : null,
    ].filter(Boolean);

    res.setHeader('Set-Cookie', cookieParts.join('; '));
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Admin login error:', err);
    return res.status(500).json({ error: 'Authentication failed' });
  }
}
