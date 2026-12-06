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

    const servicesText = services
      .map((s) => (s === 'graphics-video' ? 'Graphics & Video' : 'Web / App Dev & Automation'))
      .join(' + ');

    const lines = [
      '🔥 NEW PROJECT BRIEF — FOUR46 STUDIO',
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

    const message = lines.join('\n');
    const targetNumber = (process.env.WHATSAPP_TO || '918360915532').replace(/\D/g, '');
    let delivered = false;
    let provider = 'none';

    // 1. Meta WhatsApp Cloud API (if configured)
    if (process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID) {
      const metaRes = await fetch(
        `https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: targetNumber,
            type: 'text',
            text: { body: message },
          }),
        }
      );
      if (!metaRes.ok) {
        const errText = await metaRes.text();
        console.error('Meta WhatsApp error:', errText);
      } else {
        delivered = true;
        provider = 'meta';
      }
    }

    // 2. Twilio WhatsApp API (if configured)
    if (!delivered && process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_WHATSAPP_FROM) {
      const auth = Buffer.from(`${process.env.TWILIO_ACCOUNT_SID}:${process.env.TWILIO_AUTH_TOKEN}`).toString('base64');
      const params = new URLSearchParams({
        From: process.env.TWILIO_WHATSAPP_FROM.startsWith('whatsapp:')
          ? process.env.TWILIO_WHATSAPP_FROM
          : `whatsapp:${process.env.TWILIO_WHATSAPP_FROM}`,
        To: `whatsapp:+${targetNumber}`,
        Body: message,
      });
      const twilioRes = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${process.env.TWILIO_ACCOUNT_SID}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: params.toString(),
        }
      );
      if (!twilioRes.ok) {
        const errText = await twilioRes.text();
        console.error('Twilio WhatsApp error:', errText);
      } else {
        delivered = true;
        provider = 'twilio';
      }
    }

    // 3. CallMeBot WhatsApp API (quickest personal WhatsApp setup)
    if (!delivered && process.env.CALLMEBOT_APIKEY) {
      const cmbUrl = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(targetNumber)}&text=${encodeURIComponent(message)}&apikey=${encodeURIComponent(process.env.CALLMEBOT_APIKEY)}`;
      const cmbRes = await fetch(cmbUrl);
      if (!cmbRes.ok) {
        const errText = await cmbRes.text();
        console.error('CallMeBot error:', errText);
      } else {
        delivered = true;
        provider = 'callmebot';
      }
    }

    // 4. Optional custom webhook (Make / Zapier / n8n)
    if (process.env.LEADS_WEBHOOK_URL) {
      await fetch(process.env.LEADS_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...body, message, targetNumber, submittedAt: new Date().toISOString() }),
      }).catch((err) => console.error('Webhook error:', err));
      delivered = true;
      provider = provider === 'none' ? 'webhook' : `${provider}+webhook`;
    }

    console.log('LEAD_SUBMISSION', { name, company, phone: `${countryCode}${phone}`, email, provider, delivered });

    return res.status(200).json({ ok: true, delivered, provider });
  } catch (err) {
    console.error('Leads API error:', err);
    return res.status(500).json({ error: 'Failed to process lead' });
  }
}
