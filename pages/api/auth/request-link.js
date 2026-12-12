import { rateLimitShared } from '../../../lib/auth'
import { normalizeEmail } from '../../../lib/email-utils'
import { isPremiumEmail } from '../../../lib/session'
import { sendLoginLink } from '../../../lib/login-email'

// Always answers the same way for valid addresses, so the endpoint cannot be used to find out
// who is a PulseAI Pro member. A link is only emailed to active members.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  if (!(await rateLimitShared(req, res, { key: 'login', max: 5, windowMs: 60_000 }))) return

  const email = normalizeEmail(req.body?.email)
  if (!email) return res.status(400).json({ error: 'Please enter a valid email address.' })

  // Stops anyone from mail-bombing a member's inbox.
  if (!(await rateLimitShared(req, res, { key: `login-email:${email}`, max: 3, windowMs: 10 * 60_000, perIp: false }))) return

  try {
    if (await isPremiumEmail(email)) await sendLoginLink(email)
  } catch (err) {
    console.error('request-link failed:', err?.message || err)
  }
  return res.status(200).json({ ok: true })
}
