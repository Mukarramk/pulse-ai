import crypto from 'crypto'
import { getServerSupabase } from '../../lib/supabase'
import { normalizeEmail, safeEqualHex } from '../../lib/email-utils'
import { sendLoginLink } from '../../lib/login-email'

// Razorpay signs the RAW request body, so Next must not parse it.
export const config = { api: { bodyParser: false } }

// Trial customers count as active as soon as their mandate is authenticated.
const GRANT = new Set(['subscription.authenticated', 'subscription.activated', 'subscription.charged', 'subscription.resumed'])
const REVOKE = new Set(['subscription.cancelled', 'subscription.halted', 'subscription.completed', 'subscription.paused', 'subscription.expired'])

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    req.on('data', c => chunks.push(c))
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const secret = process.env.RAZORPAY_WEBHOOK_SECRET
  if (!secret) return res.status(500).json({ error: 'Webhook not configured' })

  const raw = await readRawBody(req)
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

  try {
    const supabase = getServerSupabase()
    const { error } = await supabase
      .from('subscribers')
      .upsert(
        { email, is_premium: grant, razorpay_subscription_id: subscription.id },
        { onConflict: 'email' }
      )
    if (error) throw error
    // A paying member asked for the product (which includes the newsletter), so mark them confirmed.
    await supabase.from('subscribers').update({ confirmed_at: new Date().toISOString() }).eq('email', email).is('confirmed_at', null)

    // Trial just started: send the sign-in link so the member can unlock Deep Dives straight away.
    // A mail failure must not make Razorpay retry the webhook, so it is only logged.
    if (type === 'subscription.authenticated') {
      try { await sendLoginLink(email, { welcome: true }) } catch (mailErr) {
        console.error('welcome sign-in email failed:', mailErr?.message || mailErr)
      }
    }
    return res.status(200).json({ received: true })
  } catch (err) {
    // A non-2xx response makes Razorpay retry later.
    console.error('razorpay-webhook db write failed:', err?.message || err)
    return res.status(500).json({ error: 'Temporary failure' })
  }
}
