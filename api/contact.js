/**
 * Vercel Serverless Function: /api/contact
 * Supports zero-activation direct email delivery when RESEND_API_KEY or
 * WEB3FORMS_ACCESS_KEY is configured in Vercel Environment Variables.
 * Otherwise signals the client cleanly to use FormSubmit / Gmail Web / WhatsApp handoff.
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }
  body = body || {};

  // Honeypot spam filter
  if (String(body._honey || '').trim()) {
    return res.status(200).json({ ok: true, filtered: true });
  }

  const name = String(body.name || '').trim().slice(0, 120);
  const email = String(body.email || '').trim().slice(0, 160);
  const scope = String(body.scope || 'General Inquiry').trim().slice(0, 180);
  const message = String(body.message || '').trim().slice(0, 4000);

  if (!name || !email || !message) {
    return res.status(400).json({ ok: false, error: 'Missing required fields' });
  }

  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey) {
    try {
      const apiRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: process.env.RESEND_FROM || 'Portfolio Brief <onboarding@resend.dev>',
          to: ['parthivp1403@gmail.com'],
          reply_to: email,
          subject: `Portfolio Inquiry (${scope}) — ${name}`,
          text: `From: ${name} (${email})\nScope: ${scope}\n\n${message}`,
        }),
      });
      if (apiRes.ok) {
        return res.status(200).json({ ok: true, provider: 'resend' });
      }
    } catch {
      // Fall through cleanly
    }
  }

  const web3Key = process.env.WEB3FORMS_ACCESS_KEY;
  if (web3Key) {
    try {
      const apiRes = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          access_key: web3Key,
          name,
          email,
          subject: `Portfolio Inquiry (${scope}) — ${name}`,
          message: `Scope: ${scope}\n\n${message}`,
        }),
      });
      const data = await apiRes.json().catch(() => ({}));
      if (apiRes.ok && data.success) {
        return res.status(200).json({ ok: true, provider: 'web3forms' });
      }
    } catch {
      // Fall through cleanly
    }
  }

  return res.status(200).json({ ok: false, fallback: true });
}
