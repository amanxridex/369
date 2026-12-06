import { getPool, ensureVisitorsTable } from './db.js';

function getClientIp(req) {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.length > 0) {
    return xff.split(',')[0].trim();
  }
  return req.headers['x-real-ip'] || req.socket?.remoteAddress || 'Unknown';
}

function detectDevice(ua = '') {
  if (/iPhone|iPad|iPod/i.test(ua)) return 'iOS';
  if (/Android/i.test(ua)) return 'Android';
  if (/Macintosh|Mac OS X/i.test(ua)) return 'macOS';
  if (/Windows/i.test(ua)) return 'Windows';
  if (/Linux/i.test(ua)) return 'Linux';
  return 'Other';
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
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const path = String(body.path || '/').slice(0, 255);

    // Do not log visits to /admin itself
    if (path.startsWith('/admin')) {
      return res.status(200).json({ ok: true, skipped: true });
    }

    const ip = getClientIp(req);
    const ua = String(req.headers['user-agent'] || '');
    const device = detectDevice(ua);
    const referrer = String(body.referrer || req.headers['referer'] || 'Direct').slice(0, 500);
    const connectionType = String(body.connectionType || 'Unknown').slice(0, 120);
    const istTime = formatIstTime();

    let country = String(req.headers['x-vercel-ip-country'] || '');
    let city = decodeURIComponent(String(req.headers['x-vercel-ip-city'] || ''));
    let region = String(req.headers['x-vercel-ip-country-region'] || '');
    let isp = '';

    // Enrich ISP & geo details from IP when public
    const isPrivateIp =
      !ip ||
      ip === 'Unknown' ||
      ip.startsWith('127.') ||
      ip.startsWith('10.') ||
      ip.startsWith('192.168.') ||
      ip === '::1';

    if (!isPrivateIp) {
      try {
        const geoRes = await fetch(
          `http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,country,regionName,city,isp,org,as`,
          { signal: AbortSignal.timeout(2500) }
        );
        if (geoRes.ok) {
          const geo = await geoRes.json();
          if (geo.status === 'success') {
            country = geo.country || country;
            city = geo.city || city;
            region = geo.regionName || region;
            isp = [geo.isp, geo.org].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(' · ');
          }
        }
      } catch {
        // Fallback to Vercel headers if lookup times out
      }
    }

    await ensureVisitorsTable();
    const db = getPool();
    await db.query(
      `INSERT INTO visitors (ip, country, city, region, isp, connection_type, path, referrer, user_agent, device, ist_time)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        ip,
        country || 'Unknown',
        city || 'Unknown',
        region || '',
        isp || 'Unknown ISP',
        connectionType,
        path,
        referrer,
        ua,
        device,
        istTime,
      ]
    );

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Track error:', err);
    return res.status(500).json({ error: 'Tracking failed' });
  }
}
