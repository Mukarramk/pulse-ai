import Razorpay from 'razorpay'
import { normalizeEmail } from '../../lib/email-utils'
import { rateLimitShared } from '../../lib/auth'

// Plan IDs differ between Razorpay test mode and live mode. Set these in Vercel for each environment;
// the values below are the existing plans and remain the fallback.
const PLAN_IDS = {
  monthly: process.env.RAZORPAY_PLAN_MONTHLY || 'plan_TwW9KYKakmfvZV',
  annual: process.env.RAZORPAY_PLAN_ANNUAL || 'plan_TwWBz1qPxResEW',
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  if (!(await rateLimitShared(req, res, { key: 'checkout', max: 6, windowMs: 60_000 }))) return

  const { email: rawEmail, planType, gateway } = req.body || {}
  const email = normalizeEmail(rawEmail)

  if (!email) return res.status(400).json({ error: 'Please enter a valid email address.' })
  if (!Object.prototype.hasOwnProperty.call(PLAN_IDS, planType)) {
    return res.status(400).json({ error: 'Invalid plan type' })
  }
  if (gateway && gateway !== 'razorpay') {
    return res.status(400).json({ error: 'International payments are not available yet.' })
  }

  try {
    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    })

    // 30-day free trial: the first charge happens 30 days from now.
    const startAt = Math.floor(Date.now() / 1000) + 30 * 24 * 60 * 60

    const subscription = await razorpay.subscriptions.create({
      plan_id: PLAN_IDS[planType],
      customer_notify: 1,
      total_count: planType === 'monthly' ? 12 : 1,
      start_at: startAt,
      quantity: 1,
      // The webhook uses this to know which subscriber to upgrade.
      notes: { email, plan: planType },
    })

    return res.status(200).json({
      subscriptionId: subscription.id,
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID,
    })
  } catch (err) {
    console.error('create-checkout failed:', err?.error?.description || err?.message || err)
    return res.status(500).json({ error: 'Could not start checkout. Please try again.' })
  }
}
