const crypto = require('crypto')
const { getServerSupabase } = require('./supabase')

// Stateless signed tokens (HMAC-SHA256). Two kinds, which cannot be swapped for each other:
//   login   - emailed magic link, valid 15 minutes
//   session - browser cookie, valid 30 days. Premium status is re-checked in the database on
//             every request, so cancelling a subscription takes effect immediately.
const COOKIE = 'pulse_session'
const TTL = { login: 15 * 60, session: 30 * 24 * 60 * 60 }

function secret() {
  // Production needs its own dedicated secret; the CRON_SECRET fallback is for local development only.
  const s = process.env.SESSION_SECRET || (process.env.NODE_ENV === 'production' ? '' : process.env.CRON_SECRET)
  if (!s) throw new Error('SESSION_SECRET is not set')
  return s
}

function hmac(payload) {
  return crypto.createHmac('sha256', secret()).update(payload).digest('base64url')
}

function signToken(type, email) {
  const payload = Buffer.from(
    JSON.stringify({ t: type, e: email, x: Math.floor(Date.now() / 1000) + TTL[type], j: crypto.randomBytes(16).toString('hex') })
  ).toString('base64url')
  return `${payload}.${hmac(payload)}`
}

// Returns { email, jti } for a valid, unexpired token of this type, else null.
function verifyTokenData(type, token) {
  if (typeof token !== 'string' || token.length > 2048) return null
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
    return { email: data.e, jti: typeof data.j === 'string' ? data.j : null }
  } catch {
    return null
  }
}

function verifyToken(type, token) {
  const d = verifyTokenData(type, token)
  return d ? d.email : null
}

// Login links are single-use: the first successful call records the token id; any replay is refused.
// Fails closed: if the database cannot record the use, the link is not accepted.
async function consumeLoginToken(token) {
  const d = verifyTokenData('login', token)
  if (!d || !d.jti) return null
  try {
    const supabase = getServerSupabase()
    const { error } = await supabase.from('used_login_tokens').insert({ jti: d.jti })
    if (error) return null // 23505 = already used
    // Housekeeping: used ids only matter until the 15-minute token expires.
    await supabase.from('used_login_tokens').delete().lt('used_at', new Date(Date.now() - 24 * 3600 * 1000).toISOString())
  } catch (err) {
    console.error('consumeLoginToken failed:', err?.message || err)
    return null
  }
  return d.email
}

function parseCookies(req) {
  const out = {}
  for (const part of String(req.headers?.cookie || '').split(';')) {
    const i = part.indexOf('=')
    if (i < 0) continue
    const raw = part.slice(i + 1).trim()
    let value = raw
    try { value = decodeURIComponent(raw) } catch { /* malformed cookie: keep it raw; it will fail verification */ }
    out[part.slice(0, i).trim()] = value
  }
  return out
}

function getSessionEmail(req) {
  try {
    return verifyToken('session', parseCookies(req)[COOKIE])
  } catch (err) {
    console.error('getSessionEmail failed:', err?.message || err)
    return null // fail closed: treat as signed out
  }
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
  signToken, verifyToken, verifyTokenData, consumeLoginToken, getSessionEmail, setSessionCookie, clearSessionCookie,
  isPremiumEmail, getPremiumSession,
}
