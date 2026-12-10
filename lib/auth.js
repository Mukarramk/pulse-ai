const crypto = require('crypto')

function safeEqual(a, b) {
  const ab = Buffer.from(String(a))
  const bb = Buffer.from(String(b))
  if (ab.length !== bb.length) return false
  return crypto.timingSafeEqual(ab, bb)
}

/**
 * Guard for cron and internal routes.
 * Vercel sends `Authorization: Bearer <CRON_SECRET>` on cron calls when the
 * CRON_SECRET env var is set. Fails closed if the secret is missing.
 * Returns true when the request may proceed; otherwise it has already responded.
 */
function requireCron(req, res) {
  const secret = process.env.CRON_SECRET
  if (!secret) {
    res.status(500).json({ error: 'Server misconfigured' })
    return false
  }
  const header = req.headers.authorization || ''
  if (!safeEqual(header, `Bearer ${secret}`)) {
    res.status(401).json({ error: 'Unauthorized' })
    return false
  }
  return true
}

/**
 * Tiny best-effort in-memory rate limiter. Serverless instances do not share
 * memory, so this only slows down casual abuse. Use Upstash/Vercel KV or
 * Turnstile for a real limit.
 */
const buckets = new Map()
function rateLimit(req, res, { key, max = 10, windowMs = 60_000, perIp = true }) {
  const fwd = req.headers['x-forwarded-for']
  const ip = (Array.isArray(fwd) ? fwd[0] : (fwd || '')).split(',')[0].trim() || req.socket?.remoteAddress || 'unknown'
  const id = perIp ? `${key}:${ip}` : key
  const now = Date.now()
  const hit = buckets.get(id)
  if (!hit || now > hit.reset) {
    buckets.set(id, { count: 1, reset: now + windowMs })
  } else {
    hit.count += 1
    if (hit.count > max) {
      res.setHeader('Retry-After', Math.ceil((hit.reset - now) / 1000))
      res.status(429).json({ error: 'Too many requests. Please try again shortly.' })
      return false
    }
  }
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (now > v.reset) buckets.delete(k)
  }
  return true
}

module.exports = { requireCron, rateLimit, safeEqual }
