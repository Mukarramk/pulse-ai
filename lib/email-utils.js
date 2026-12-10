const crypto = require('crypto')
const { SITE_URL } = require('./site')

const EMAIL_RE = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]{2,}$/

function normalizeEmail(value) {
  if (typeof value !== 'string') return null
  const e = value.trim().toLowerCase()
  if (e.length > 254 || !EMAIL_RE.test(e)) return null
  return e
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

// Only allow http(s) URLs in emails. Anything else becomes null.
function safeUrl(value) {
  try {
    const u = new URL(String(value))
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null
  } catch {
    return null
  }
}

function tokenSecret() {
  const s = process.env.UNSUBSCRIBE_SECRET || process.env.CRON_SECRET
  if (!s) throw new Error('UNSUBSCRIBE_SECRET (or CRON_SECRET) is not set')
  return s
}

function unsubscribeToken(email) {
  return crypto.createHmac('sha256', tokenSecret()).update(`unsub:${email}`).digest('hex')
}

function verifyUnsubscribeToken(email, token) {
  if (typeof token !== 'string' || !email) return false
  const expected = Buffer.from(unsubscribeToken(email))
  const given = Buffer.from(token)
  return expected.length === given.length && crypto.timingSafeEqual(expected, given)
}

function confirmToken(email) {
  return crypto.createHmac('sha256', tokenSecret()).update(`confirm:${email}`).digest('hex')
}

function verifyConfirmToken(email, token) {
  if (typeof token !== 'string' || !email) return false
  const expected = Buffer.from(confirmToken(email))
  const given = Buffer.from(token)
  return expected.length === given.length && crypto.timingSafeEqual(expected, given)
}

function confirmUrl(email) {
  return `${SITE_URL}/api/confirm?email=${encodeURIComponent(email)}&token=${confirmToken(email)}`
}

function safeEqualHex(a, b) {
  const ab = Buffer.from(String(a), 'utf8')
  const bb = Buffer.from(String(b), 'utf8')
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb)
}

function unsubscribeUrl(email) {
  return `${SITE_URL}/api/unsubscribe?email=${encodeURIComponent(email)}&token=${unsubscribeToken(email)}`
}

module.exports = { normalizeEmail, escapeHtml, safeUrl, unsubscribeToken, verifyUnsubscribeToken, unsubscribeUrl, safeEqualHex, confirmToken, verifyConfirmToken, confirmUrl }
