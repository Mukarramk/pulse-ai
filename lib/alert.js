const { Resend } = require('resend')
const { CONTACT_EMAIL } = require('./site')

/**
 * Best-effort alert email to the site owner when a cron job fails.
 * Never throws. Always also logs, so Vercel logs hold the details.
 */
async function alertOwner(subject, details) {
  console.error(`[ALERT] ${subject}`, details)
  if (!process.env.RESEND_API_KEY) return
  try {
    const resend = new Resend(process.env.RESEND_API_KEY)
    await resend.emails.send({
      from: process.env.NEWSLETTER_FROM || 'PulseAI <onboarding@resend.dev>',
      to: CONTACT_EMAIL,
      subject: `[PulseAI] ${subject}`,
      text: typeof details === 'string' ? details : JSON.stringify(details, null, 2),
    })
  } catch (err) {
    console.error('Alert email failed:', err?.message || err)
  }
}

module.exports = { alertOwner }
