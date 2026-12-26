import { createClient } from '@supabase/supabase-js'
import { verifyResendWebhook, resendEventStatus, validateResendEvent } from '../../../lib/resend-webhook'

export const config = { api: { bodyParser: false } }

async function readRawBody(req, maxBytes = 64 * 1024) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > maxBytes) { const error = new Error('Webhook payload too large'); error.code = 'PAYLOAD_TOO_LARGE'; throw error }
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
  } catch (error) {
    return res.status(error?.code === 'PAYLOAD_TOO_LARGE' ? 413 : 400).json({ error: error?.code === 'PAYLOAD_TOO_LARGE' ? 'Webhook payload too large' : 'Webhook body could not be read' })
  }

  if (!verifyResendWebhook(rawBody, req.headers, secret)) {
    return res.status(400).json({ error: 'Invalid webhook signature' })
  }

  let event
  try { event = JSON.parse(rawBody.toString('utf8')) } catch (_) {
    return res.status(400).json({ error: 'Invalid webhook payload' })
  }

  const eventId = req.headers['svix-id']
  const validation = validateResendEvent(event)
  if (!validation.valid || typeof eventId !== 'string' || !eventId.trim()) return res.status(400).json({ error: 'Invalid webhook event structure' })
  const eventType = validation.eventType
  const providerMessageId = validation.providerMessageId
  const deliveryToken = validation.deliveryToken
  const eventAt = validation.eventAt
  const status = resendEventStatus(eventType)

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
    if (!['duplicate', 'matched', 'unmatched', 'ignored'].includes(data)) throw new Error('Webhook RPC returned an unknown processing status')
    if (data === 'unmatched') console.warn('Resend webhook event stored for reconciliation:', { eventId, eventType })
    return res.status(200).json({ received: true, duplicate: data === 'duplicate', processing_status: data })
  } catch (error) {
    console.error('Resend webhook processing failed:', error?.message || 'unknown error')
    return res.status(500).json({ error: 'Webhook processing failed' })
  }
}
