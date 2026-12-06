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

    const lines = [
      'NEW PROJECT BRIEF — FOUR46 STUDIO',
      '',
      `Name: ${name}`,
      `Company / Brand: ${company}`,
      `Phone: ${countryCode} ${phone}`,
      `Email: ${email}`,
      `Services: ${servicesText || 'Not specified'}`,
      buildItems.length ? `Building: ${buildItems.join(', ')}` : null,
      crazyIdea.trim() ? `Brief / Vision: ${crazyIdea.trim()}` : null,
      timeline ? `Timeline: ${timeline}` : null,
      budget ? `Budget: ${budget}` : null,
    ].filter(Boolean);

    const textBody = lines.join('\n');
    const subject = `New Lead: ${name} (${company}) — Four46 Studio`;
    let delivered = false;
    let provider = 'none';

    // 1. Resend API (if RESEND_API_KEY is configured in Vercel)
    if (process.env.RESEND_API_KEY) {
      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: process.env.RESEND_FROM || 'Four46 Leads <onboarding@resend.dev>',
          to: [toEmail],
          reply_to: email,
          subject,
          text: textBody,
        }),
      });
      if (resendRes.ok) {
        delivered = true;
        provider = 'resend';
      } else {
        console.error('Resend error:', await resendRes.text());
      }
    }

    // 2. FormSubmit AJAX fallback (zero-config email forwarding to info@four46.space)
    if (!delivered) {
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
      if (fsRes.ok) {
        delivered = true;
        provider = 'formsubmit';
      } else {
        console.error('FormSubmit error:', await fsRes.text());
      }
    }

    console.log('LEAD_EMAIL_SUBMISSION', { name, company, email, toEmail, provider, delivered });

    return res.status(200).json({ ok: true, delivered, provider });
  } catch (err) {
    console.error('Leads API error:', err);
    return res.status(500).json({ error: 'Failed to process lead' });
  }
}
