import { verifyToken, setSessionCookie } from '../../../lib/session'

// Opened from the emailed link. Trades a valid 15-minute login token for a 30-day session cookie.
export default function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store')
  res.setHeader('Referrer-Policy', 'no-referrer')

  let email = null
  try {
    email = verifyToken('login', typeof req.query.token === 'string' ? req.query.token : '')
  } catch (err) {
    console.error('verify failed:', err?.message || err)
  }

  if (!email) return res.redirect(302, '/signin?error=expired')

  setSessionCookie(res, email)
  return res.redirect(302, '/deep-dives')
}
