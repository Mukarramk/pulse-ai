const crypto = require('crypto')

function headerValue(headers, name) {
  const value = headers && headers[name]
  return Array.isArray(value) ? value[0] : value
}

function verifyResendWebhook(rawBody, headers, secret, nowMs = Date.now()) {
  const id = headerValue(headers, 'svix-id')
  const timestamp = headerValue(headers, 'svix-timestamp')
  const signature = headerValue(headers, 'svix-signature')
  if (!id || !timestamp || !signature || !secret) return false

  const timestampNumber = Number(timestamp)
  if (!Number.isFinite(timestampNumber) || Math.abs(Math.floor(nowMs / 1000) - timestampNumber) > 300) return false

  const encodedSecret = String(secret).replace(/^whsec_/, '')
  let key
  try { key = Buffer.from(encodedSecret, 'base64') } catch (_) { return false }
  if (!key.length) return false

  const signedContent = id + '.' + timestamp + '.' + Buffer.from(rawBody).toString('utf8')
  const expected = crypto.createHmac('sha256', key).update(signedContent).digest()
  const signatures = String(signature).split(' ').map(value => value.trim()).filter(Boolean)
  return signatures.some(value => {
    const parts = value.split(',')
    if (parts.length !== 2 || parts[0] !== 'v1') return false
    let candidate
    try { candidate = Buffer.from(parts[1], 'base64') } catch (_) { return false }
    return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected)
  })
}

function resendEventStatus(eventType) {
  const statuses = {
    'email.sent': 'accepted',
    'email.delivered': 'delivered',
    'email.delivery_delayed': 'delayed',
    'email.bounced': 'bounced',
    'email.complained': 'complained',
    'email.failed': 'failed',
    'email.suppressed': 'failed'
  }
  return statuses[eventType] || null
}

module.exports = { verifyResendWebhook, resendEventStatus }
