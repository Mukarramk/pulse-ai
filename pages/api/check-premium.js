import { rateLimit } from '../../lib/auth'
import { getPremiumSession } from '../../lib/session'

// Reports whether the signed-in visitor (session cookie) is an active PulseAI Pro member.
// The email address is never accepted from the client, so it cannot be used to check or
// borrow someone else's membership.
export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })
  if (!rateLimit(req, res, { key: 'check-premium', max: 300, windowMs: 60_000 })) return

  res.setHeader('Cache-Control', 'private, no-store')
  try {
    const { email, isPremium } = await getPremiumSession(req)
    return res.status(200).json({ signedIn: !!email, isPremium, email: email || null })
  } catch (err) {
    console.error('check-premium failed:', err?.message || err)
    return res.status(200).json({ signedIn: false, isPremium: false, email: null })
  }
}
