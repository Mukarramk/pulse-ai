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


function validateResendEvent(event) {
  if (!event || typeof event !== 'object' || Array.isArray(event)) return { valid: false }
  if (typeof event.type !== 'string' || !event.type.trim()) return { valid: false }
  if (!event.data || typeof event.data !== 'object' || Array.isArray(event.data)) return { valid: false }
  if (typeof event.created_at !== 'string' || !Number.isFinite(Date.parse(event.created_at))) return { valid: false }
  const tags=event.data.tags
  const tag=Array.isArray(tags)?tags.find(item=>item&&item.name==='pulseai_delivery'):null
  const token=tag?tag.value:(tags&&tags.pulseai_delivery)
  if (token!==undefined&&token!==null&&(typeof token!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(token))) return {valid:false}
  const messageId=event.data.email_id||event.data.id
  if(messageId!==undefined&&messageId!==null&&typeof messageId!=='string') return {valid:false}
  return {valid:true,eventType:event.type.trim(),providerMessageId:typeof messageId==='string'?messageId:null,deliveryToken:typeof token==='string'?token:null,eventAt:new Date(event.created_at).toISOString()}
}

module.exports = { verifyResendWebhook, resendEventStatus, validateResendEvent }
