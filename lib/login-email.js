const { Resend } = require('resend')
const { SITE_URL } = require('./site')
const { escapeHtml } = require('./email-utils')
const { signToken } = require('./session')

const FROM = process.env.NEWSLETTER_FROM || 'PulseAI <onboarding@resend.dev>'

/**
 * Emails a 15-minute sign-in link. `welcome` is used right after a trial starts.
 * Throws on a send failure so callers can decide whether that matters.
 */
async function sendLoginLink(email, { welcome = false } = {}) {
  const link = `${SITE_URL}/api/auth/verify?token=${encodeURIComponent(signToken('login', email))}`
  const resend = new Resend(process.env.RESEND_API_KEY)
  const heading = welcome ? 'Your PulseAI Pro trial has started' : 'Sign in to PulseAI'
  const intro = welcome
    ? 'Thanks for starting your free trial. Use the button below to sign in and unlock Deep Dives.'
    : 'Use the button below to sign in to PulseAI Pro.'

  const { error } = await resend.emails.send({
    from: FROM,
    to: email,
    subject: welcome ? 'Your PulseAI Pro trial is live — sign in' : 'Your PulseAI sign-in link',
    html: `<!DOCTYPE html>
<html><body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #fafafa; margin: 0; padding: 0;">
  <div style="max-width: 560px; margin: 0 auto; background: #ffffff; padding: 40px 32px;">
    <div style="font-size: 22px; font-weight: 800; letter-spacing: -0.02em; color: #0a0a0a; margin-bottom: 24px;">PulseAI</div>
    <h1 style="font-size: 22px; font-weight: 800; margin: 0 0 12px 0; color: #0a0a0a;">${escapeHtml(heading)}</h1>
    <p style="font-size: 15px; line-height: 1.7; color: #333; margin: 0 0 24px 0;">${escapeHtml(intro)}</p>
    <a href="${escapeHtml(link)}" style="display: inline-block; background: #2563eb; color: #ffffff; padding: 14px 28px; border-radius: 8px; text-decoration: none; font-weight: 700; font-size: 15px;">Sign in to PulseAI</a>
    <p style="font-size: 13px; line-height: 1.6; color: #888; margin: 24px 0 0 0;">This link works for 15 minutes. If you did not ask for it, you can ignore this email — nothing happens unless the link is opened.</p>
  </div>
</body></html>`,
  })
  if (error) throw new Error(error.message || 'login email failed')
}

module.exports = { sendLoginLink }
