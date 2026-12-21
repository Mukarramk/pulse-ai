import { Resend } from 'resend'
import { getServerSupabase } from '../../lib/supabase'
import { normalizeEmail, confirmUrl } from '../../lib/email-utils'
import { rateLimitShared } from '../../lib/auth'

const FROM = process.env.NEWSLETTER_FROM || 'PulseAI <onboarding@resend.dev>'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }
  if (!(await rateLimitShared(req, res, { key: 'subscribe', max: 8, windowMs: 60_000 }))) return

  const body = req.body || {}

  // Honeypot: real users never fill this hidden field, bots usually do.
  if (typeof body.website === 'string' && body.website.trim() !== '') {
    return res.status(200).json({ success: true, message: 'Subscribed!' })
  }

  const email = normalizeEmail(body.email)
  if (!email) {
    return res.status(400).json({ error: 'Please enter a valid email address.' })
  }

  // Per-email throttle so nobody can use the form to spam one person's inbox.
  if (!(await rateLimitShared(req, res, { key: `subscribe:${email}`, max: 2, windowMs: 10 * 60_000, perIp: false }))) return

  const supabase = getServerSupabase()
  const { data: existing, error: lookupError } = await supabase
    .from('subscribers').select('confirmed_at').eq('email', email).maybeSingle()
  if (lookupError) {
    console.error('subscribe lookup failed:', lookupError.message)
    return res.status(500).json({ error: 'Could not subscribe right now. Please try again.' })
  }

  // Already confirmed: say nothing different (no way to probe who is subscribed) and send nothing.
  if (existing && existing.confirmed_at) {
    return res.status(200).json({ success: true, message: 'Check your inbox to confirm.' })
  }

  if (!existing) {
    // Attribution is optional: if the columns have not been added yet, fall back to a plain insert.
    const a = body.attribution && typeof body.attribution === 'object' ? body.attribution : {}
    const clean = v => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 100) : null)
    const attribution = {
      utm_source: clean(a.utm_source), utm_medium: clean(a.utm_medium),
      utm_campaign: clean(a.utm_campaign), utm_content: clean(a.utm_content),
      signup_page: clean(a.page),
    }
    let { error } = await supabase.from('subscribers').insert({ email, ...attribution })
    if (error && error.code !== '23505' && /column|schema cache/i.test(error.message || '')) {
      ;({ error } = await supabase.from('subscribers').insert({ email }))
    }
    if (error && error.code !== '23505') {
      console.error('subscribe insert failed:', error.message)
      return res.status(500).json({ error: 'Could not subscribe right now. Please try again.' })
    }
  }

  try {
    const resend = new Resend(process.env.RESEND_API_KEY)
    const confirm = confirmUrl(email)
    await resend.emails.send({
      from: FROM,
      to: email,
      subject: 'Confirm your PulseAI subscription',
      html: `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #fafafa; margin: 0; padding: 0;">
  <div style="max-width: 600px; margin: 0 auto; background: #ffffff; padding: 40px 32px;">
    <div style="font-size: 24px; font-weight: 800; letter-spacing: -0.02em; color: #0a0a0a; margin-bottom: 24px;">PulseAI</div>
    <h1 style="font-size: 24px; font-weight: 800; margin: 0 0 16px 0; color: #0a0a0a;">One click to confirm</h1>
    <p style="font-size: 16px; line-height: 1.7; color: #333; margin: 0 0 24px 0;">Confirm your email to start getting the daily PulseAI brief: the 4 stories that matter, with a clear "why it matters".</p>
    <a href="${confirm}" style="display: inline-block; background: #0a0a0a; color: #ffffff; padding: 14px 28px; border-radius: 8px; text-decoration: none; font-weight: 700; font-size: 15px;">Confirm my subscription</a>
    <p style="font-size: 13px; line-height: 1.6; color: #777; margin: 24px 0 0 0;">If you did not sign up, ignore this email and you will not hear from us again.</p>
  </div>
</body></html>`,
    })
  } catch (emailError) {
    console.error('Confirmation email failed:', emailError?.message || emailError)
    return res.status(500).json({ error: 'Could not send the confirmation email. Please try again.' })
  }

  return res.status(200).json({ success: true, message: 'Check your inbox to confirm.' })
}
