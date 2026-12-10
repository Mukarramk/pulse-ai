import { Resend } from 'resend'
import { getServerSupabase } from '../../lib/supabase'
import { normalizeEmail, verifyConfirmToken, unsubscribeUrl } from '../../lib/email-utils'
import { SITE_URL } from '../../lib/site'

const FROM = process.env.NEWSLETTER_FROM || 'PulseAI <onboarding@resend.dev>'

// GET  /api/confirm?email=&token=  -> sends the reader to a confirm page (safe against mail scanners that prefetch links)
// POST /api/confirm?email=&token=  -> marks the subscription confirmed and sends the welcome email
export default async function handler(req, res) {
  const email = normalizeEmail(typeof req.query.email === 'string' ? req.query.email : '')
  const token = typeof req.query.token === 'string' ? req.query.token : ''

  if (!email || !verifyConfirmToken(email, token)) {
    if (req.method === 'GET') return res.redirect(302, '/confirm?invalid=1')
    return res.status(400).json({ error: 'Invalid confirmation link' })
  }
  if (req.method === 'GET') {
    return res.redirect(302, `/confirm?email=${encodeURIComponent(email)}&token=${encodeURIComponent(token)}`)
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  try {
    const supabase = getServerSupabase()
    const { data, error } = await supabase
      .from('subscribers')
      .update({ confirmed_at: new Date().toISOString() })
      .eq('email', email)
      .is('confirmed_at', null)
      .select('email')
    if (error) throw error

    // Only the first confirmation sends the welcome email; repeat clicks are harmless.
    if (data && data.length > 0) {
      try {
        const unsub = unsubscribeUrl(email)
        await new Resend(process.env.RESEND_API_KEY).emails.send({
          from: FROM,
          to: email,
          subject: 'Welcome to PulseAI',
          headers: {
            'List-Unsubscribe': `<${unsub}>`,
            'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
          },
          html: `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #fafafa; margin: 0; padding: 0;">
  <div style="max-width: 600px; margin: 0 auto; background: #ffffff; padding: 40px 32px;">
    <div style="font-size: 24px; font-weight: 800; letter-spacing: -0.02em; color: #0a0a0a; margin-bottom: 24px;">PulseAI</div>
    <h1 style="font-size: 26px; font-weight: 800; margin: 0 0 16px 0; color: #0a0a0a;">You're in. Welcome to PulseAI</h1>
    <p style="font-size: 16px; line-height: 1.7; color: #333; margin: 0 0 16px 0;">Every morning we'll send the 4 most important AI and tech stories, each with a clear <strong>"why it matters"</strong>, so you can stay informed in 5 minutes.</p>
    <div style="background: #f5f7ff; border: 1px solid #e5e7eb; border-radius: 12px; padding: 24px; margin: 28px 0; text-align: center;">
      <div style="font-size: 13px; font-weight: 700; color: #2563eb; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 8px;">PulseAI Pro</div>
      <p style="font-size: 15px; line-height: 1.6; color: #444; margin: 0 0 16px 0;">Ad-free newsletters, story archive access and in-depth <strong>Deep Dives</strong>.</p>
      <div style="font-size: 13px; color: #666; margin: 0 0 16px 0;"><strong>₹199/month</strong> or <strong>₹1,999/year</strong>, with a 1-month free trial</div>
      <a href="${SITE_URL}/#pricing" style="display: inline-block; background: #0a0a0a; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 700; font-size: 15px;">See Pro</a>
    </div>
    <p style="font-size: 15px; color: #333; margin: 0;">The PulseAI Team</p>
    <p style="font-size: 12px; color: #999; margin: 28px 0 0 0; padding-top: 20px; border-top: 1px solid #eaeaea; text-align: center;">
      <a href="${SITE_URL}/terms" style="color: #999;">Terms</a> · <a href="${SITE_URL}/privacy" style="color: #999;">Privacy</a> · <a href="${unsub}" style="color: #999;">Unsubscribe</a>
    </p>
  </div>
</body></html>`,
        })
      } catch (mailErr) {
        console.error('welcome email failed:', mailErr?.message || mailErr)
      }
    }
    return res.status(200).json({ success: true })
  } catch (err) {
    console.error('confirm failed:', err?.message || err)
    return res.status(500).json({ error: 'Could not confirm. Please try again.' })
  }
}
