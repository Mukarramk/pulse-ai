import { createClient } from '@supabase/supabase-js'
import { verifyResendWebhook, resendEventStatus } from '../../../lib/resend-webhook'

export const config = { api: { bodyParser: false } }

async function readRawBody(req, maxBytes = 64 * 1024) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > maxBytes) throw new Error('Webhook payload too large')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const secret = process.env.RESEND_WEBHOOK_SECRET
  if (!secret) return res.status(503).json({ error: 'Webhook is not configured' })

  let rawBody
  try {
    rawBody = await readRawBody(req)
  } catch (_) {
    return res.status(413).json({ error: 'Webhook payload too large' })
  }

  if (!verifyResendWebhook(rawBody, req.headers, secret)) {
    return res.status(400).json({ error: 'Invalid webhook signature' })
  }

  let event
  try { event = JSON.parse(rawBody.toString('utf8')) } catch (_) {
    return res.status(400).json({ error: 'Invalid webhook payload' })
  }

  const eventId = req.headers['svix-id']
  const eventType = typeof event.type === 'string' ? event.type : ''
  const providerMessageId = event.data && (event.data.email_id || event.data.id)
  const status = resendEventStatus(eventType)
  const rawTags = event.data && event.data.tags
  const deliveryToken = Array.isArray(rawTags)
    ? (rawTags.find(tag => tag && tag.name === 'pulseai_delivery') || {}).value
    : rawTags && rawTags.pulseai_delivery
  const eventAt = event.created_at && !Number.isNaN(Date.parse(event.created_at))
    ? new Date(event.created_at).toISOString()
    : new Date().toISOString()

  try {
    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)
    const { data, error } = await supabase.rpc('apply_resend_webhook_event', {
      p_event_id: eventId,
      p_event_type: eventType || 'unknown',
      p_provider_message_id: typeof providerMessageId === 'string' ? providerMessageId : null,
      p_status: status,
      p_event_at: eventAt,
      p_delivery_token: typeof deliveryToken === 'string' ? deliveryToken : null
    })
    if (error) throw error
    return res.status(200).json({ received: true, duplicate: data === false })
  } catch (error) {
    console.error('Resend webhook processing failed:', error?.message || 'unknown error')
    return res.status(500).json({ error: 'Webhook processing failed' })
  }
}
