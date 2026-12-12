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
function clientIp(req) {
  // On Vercel these headers are set by the platform and cannot be supplied by the visitor.
  const h = req.headers
  const pick = v => (Array.isArray(v) ? v[0] : (v || '')).split(',')[0].trim()
  return pick(h['x-vercel-forwarded-for']) || pick(h['x-real-ip']) || pick(h['x-forwarded-for']) || req.socket?.remoteAddress || 'unknown'
}

function rateLimit(req, res, { key, max = 10, windowMs = 60_000, perIp = true }) {
  const ip = clientIp(req)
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

/**
 * Rate limit shared by every serverless instance, stored in Supabase (see rate_limit_hit in the database).
 * If the database cannot be reached it falls back to the per-instance limiter, so a database blip never
 * takes signup or sign-in down.
 */
async function rateLimitShared(req, res, opts) {
  const { key, max = 10, windowMs = 60_000, perIp = true } = opts
  try {
    const { getServerSupabase } = require('./supabase')
    const id = perIp ? `${key}:${clientIp(req)}` : key
    const { data, error } = await getServerSupabase().rpc('rate_limit_hit', {
      p_key: id.slice(0, 200),
      p_window_seconds: Math.max(1, Math.round(windowMs / 1000)),
      p_max: max,
    })
    if (error) throw error
    if (data === false) {
      res.setHeader('Retry-After', Math.ceil(windowMs / 1000))
      res.status(429).json({ error: 'Too many requests. Please try again shortly.' })
      return false
    }
    return true
  } catch (err) {
    console.error('shared rate limit unavailable, using in-memory:', err?.message || err)
    return rateLimit(req, res, opts)
  }
}

module.exports = { requireCron, rateLimit, rateLimitShared, safeEqual }
