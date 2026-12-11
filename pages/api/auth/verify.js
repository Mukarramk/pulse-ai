import { verifyToken, consumeLoginToken, setSessionCookie } from '../../../lib/session'

// GET  /api/auth/verify?token=  (the emailed link) -> only checks the token and redirects to a confirm page.
//      Mail scanners that prefetch links therefore cannot use up the single-use token.
// POST /api/auth/verify {token} (button on that page) -> consumes the token once and sets the session cookie.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store')
  res.setHeader('Referrer-Policy', 'no-referrer')

  if (req.method === 'GET') {
    const token = typeof req.query.token === 'string' ? req.query.token : ''
    let ok = false
    try { ok = !!verifyToken('login', token) } catch (err) { console.error('verify failed:', err?.message || err) }
    if (!ok) return res.redirect(302, '/signin?error=expired')
    return res.redirect(302, `/signin/continue?token=${encodeURIComponent(token)}`)
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const token = typeof req.body?.token === 'string' ? req.body.token : ''
  let email = null
  try { email = await consumeLoginToken(token) } catch (err) { console.error('verify failed:', err?.message || err) }
  if (!email) return res.status(400).json({ error: 'This sign-in link has expired or was already used.' })

  setSessionCookie(res, email)
  return res.status(200).json({ ok: true })
}
