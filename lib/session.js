const crypto = require('crypto')
const { getServerSupabase } = require('./supabase')

// Stateless signed tokens (HMAC-SHA256). Two kinds, which cannot be swapped for each other:
//   login   - emailed magic link, valid 15 minutes
//   session - browser cookie, valid 30 days. Premium status is re-checked in the database on
//             every request, so cancelling a subscription takes effect immediately.
const COOKIE = 'pulse_session'
const TTL = { login: 15 * 60, session: 30 * 24 * 60 * 60 }

function secret() {
  const s = process.env.SESSION_SECRET || process.env.CRON_SECRET
  if (!s) throw new Error('SESSION_SECRET (or CRON_SECRET) is not set')
  return s
}

function hmac(payload) {
  return crypto.createHmac('sha256', secret()).update(payload).digest('base64url')
}

function signToken(type, email) {
  const payload = Buffer.from(
    JSON.stringify({ t: type, e: email, x: Math.floor(Date.now() / 1000) + TTL[type] })
  ).toString('base64url')
  return `${payload}.${hmac(payload)}`
}

function verifyToken(type, token) {
  if (typeof token !== 'string') return null
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const [payload, sig] = parts
  const expected = Buffer.from(hmac(payload))
  const given = Buffer.from(sig)
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return null
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    if (data.t !== type || typeof data.e !== 'string') return null
    if (!Number.isFinite(data.x) || data.x < Math.floor(Date.now() / 1000)) return null
    return data.e
  } catch {
    return null
  }
}

function parseCookies(req) {
  const out = {}
  for (const part of String(req.headers?.cookie || '').split(';')) {
    const i = part.indexOf('=')
    if (i < 0) continue
    out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim())
  }
  return out
}

function getSessionEmail(req) {
  return verifyToken('session', parseCookies(req)[COOKIE])
}

function cookieString(value, maxAge) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  return `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`
}
function setSessionCookie(res, email) {
  res.setHeader('Set-Cookie', cookieString(signToken('session', email), TTL.session))
}
function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', cookieString('', 0))
}

async function isPremiumEmail(email) {
  if (!email) return false
  try {
    const { data, error } = await getServerSupabase()
      .from('subscribers')
      .select('is_premium')
      .eq('email', email)
      .maybeSingle()
    return !error && !!data && data.is_premium === true
  } catch (err) {
    console.error('isPremiumEmail failed:', err?.message || err)
    return false
  }
}

// { email, isPremium } for the request's session cookie; email is null when signed out.
async function getPremiumSession(req) {
  const email = getSessionEmail(req)
  return { email, isPremium: email ? await isPremiumEmail(email) : false }
}

module.exports = {
  signToken, verifyToken, getSessionEmail, setSessionCookie, clearSessionCookie,
  isPremiumEmail, getPremiumSession,
}
