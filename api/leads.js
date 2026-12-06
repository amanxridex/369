export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const {
      name = '',
      company = '',
      countryCode = '+91',
      phone = '',
      email = '',
      services = [],
      buildItems = [],
      crazyIdea = '',
      timeline = '',
      budget = '',
    } = body;

    if (!name.trim() || !phone.trim() || !email.trim()) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const toEmail = process.env.LEADS_TO_EMAIL || 'info@four46.space';
    const servicesText = services
      .map((s) => (s === 'graphics-video' ? 'Graphics & Video' : 'Web / App Dev & Automation'))
      .join(' + ');

    const subject = `New Lead: ${name} (${company}) — Four46 Studio`;

    const fsRes = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(toEmail)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Origin: 'https://four46.space',
        Referer: 'https://four46.space/leads',
      },
      body: JSON.stringify({
        _subject: subject,
        _replyto: email,
        _template: 'table',
        _captcha: 'false',
        Name: name,
        Company: company,
        Phone: `${countryCode} ${phone}`,
        Email: email,
        Services: servicesText || 'Not specified',
        Building: buildItems.join(', ') || 'None selected',
        Brief: crazyIdea.trim() || 'N/A',
        Timeline: timeline || 'N/A',
        Budget: budget || 'N/A',
      }),
    });

    const data = await fsRes.json().catch(() => ({}));
    if (!fsRes.ok) {
      console.error('FormSubmit error:', data);
      return res.status(502).json({ ok: false, error: data.message || 'FormSubmit failed' });
    }

    return res.status(200).json({ ok: true, delivered: true, provider: 'formsubmit', data });
  } catch (err) {
    console.error('Leads API error:', err);
    return res.status(500).json({ error: 'Failed to process lead' });
  }
}
