import crypto from 'crypto'
import { getServerSupabase } from '../../lib/supabase'
import { normalizeEmail, safeEqualHex } from '../../lib/email-utils'
import { sendLoginLink } from '../../lib/login-email'

// Razorpay signs the RAW request body, so Next must not parse it.
export const config = { api: { bodyParser: false } }

// Trial customers count as active as soon as their mandate is authenticated.
const GRANT = new Set(['subscription.authenticated', 'subscription.activated', 'subscription.charged', 'subscription.resumed'])
const REVOKE = new Set(['subscription.cancelled', 'subscription.halted', 'subscription.completed', 'subscription.paused', 'subscription.expired'])

const MAX_BODY_BYTES = 256 * 1024

// Reads the raw body, refusing anything over the limit so a huge request cannot exhaust memory.
function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    let tooLarge = false
    req.on('data', c => {
      size += c.length
      if (size > MAX_BODY_BYTES) { tooLarge = true; chunks.length = 0; return } // keep draining, store nothing
      if (!tooLarge) chunks.push(c)
    })
    req.on('end', () => (tooLarge ? reject(Object.assign(new Error('Payload too large'), { code: 'TOO_LARGE' })) : resolve(Buffer.concat(chunks))))
    req.on('error', reject)
  })
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const secret = process.env.RAZORPAY_WEBHOOK_SECRET
  if (!secret) return res.status(500).json({ error: 'Webhook not configured' })

  let raw
  try {
    raw = await readRawBody(req)
  } catch (err) {
    if (err.code === 'TOO_LARGE') return res.status(413).json({ error: 'Payload too large' })
    return res.status(400).json({ error: 'Could not read request' })
  }
  const signature = req.headers['x-razorpay-signature']
  const expected = crypto.createHmac('sha256', secret).update(raw).digest('hex')

  if (typeof signature !== 'string' || !safeEqualHex(signature, expected)) {
    return res.status(400).json({ error: 'Invalid signature' })
  }

  let event
  try {
    event = JSON.parse(raw.toString('utf8'))
  } catch {
    return res.status(400).json({ error: 'Invalid payload' })
  }

  const type = event.event
  const subscription = event.payload?.subscription?.entity
  const grant = GRANT.has(type)
  const revoke = REVOKE.has(type)

  // Acknowledge events we do not act on, so Razorpay does not keep retrying them.
  if (!subscription || (!grant && !revoke)) return res.status(200).json({ received: true })

  const email = normalizeEmail(subscription.notes?.email)
  if (!email) {
    console.error('razorpay-webhook: subscription has no notes.email', subscription.id)
    return res.status(200).json({ received: true })
  }

  const eventId = typeof req.headers['x-razorpay-event-id'] === 'string' ? req.headers['x-razorpay-event-id'] : null
  const eventTime = Number.isFinite(event.created_at) ? new Date(event.created_at * 1000).toISOString() : new Date().toISOString()
  const supabase = getServerSupabase()
  let recorded = false

  try {
    // Idempotency: Razorpay retries and can deliver the same event twice. The first delivery records the id;
    // repeats are acknowledged without acting. If processing fails below, the id is released so a retry can run.
    if (eventId) {
      const { error: dupError } = await supabase.from('razorpay_events').insert({ event_id: eventId })
      if (dupError) {
        if (dupError.code === '23505') return res.status(200).json({ received: true, duplicate: true })
        throw dupError
      }
      recorded = true
    }

    // Ordering: events can arrive out of order (e.g. "cancelled" before a late "charged"). Ignore any event
    // older than the last one that changed this member's access.
    const { data: current, error: readError } = await supabase
      .from('subscribers').select('premium_event_at').eq('email', email).maybeSingle()
    if (readError) throw readError
    if (current && current.premium_event_at && new Date(current.premium_event_at) > new Date(eventTime)) {
      return res.status(200).json({ received: true, stale: true })
    }

    const { error } = await supabase
      .from('subscribers')
      .upsert(
        { email, is_premium: grant, razorpay_subscription_id: subscription.id, premium_event_at: eventTime },
        { onConflict: 'email' }
      )
    if (error) throw error
    // A brand-new paying member asked for the product (which includes the newsletter), so they start confirmed.
    // An existing row is never re-confirmed here: someone who opted out of the emails stays opted out.
    if (!current) {
      await supabase.from('subscribers').update({ confirmed_at: new Date().toISOString() }).eq('email', email).is('confirmed_at', null)
    }

    // Trial just started: send the sign-in link so the member can unlock Deep Dives straight away.
    // A mail failure must not make Razorpay retry the webhook, so it is only logged.
    if (type === 'subscription.authenticated') {
      try { await sendLoginLink(email, { welcome: true }) } catch (mailErr) {
        console.error('welcome sign-in email failed:', mailErr?.message || mailErr)
      }
    }
    return res.status(200).json({ received: true })
  } catch (err) {
    // A non-2xx response makes Razorpay retry later, so release the id and let the retry run.
    if (recorded && eventId) { try { await supabase.from('razorpay_events').delete().eq('event_id', eventId) } catch {} }
    console.error('razorpay-webhook db write failed:', err?.message || err)
    return res.status(500).json({ error: 'Temporary failure' })
  }
}
