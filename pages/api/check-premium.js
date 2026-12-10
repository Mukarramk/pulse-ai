import { getServerSupabase } from '../../lib/supabase'
import { normalizeEmail } from '../../lib/email-utils'
import { rateLimit } from '../../lib/auth'

// NOTE: this still identifies a member by email only. That is acceptable for a soft paywall on
// archive stories, but Deep Dive access needs real sign-in (magic link + session cookie) before
// it is treated as secure. See the launch review, finding S4.
export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })
  if (!rateLimit(req, res, { key: 'check-premium', max: 30, windowMs: 60_000 })) return

  const email = normalizeEmail(typeof req.query.email === 'string' ? req.query.email : '')
  if (!email) return res.status(200).json({ isPremium: false })

  try {
    const supabase = getServerSupabase()
    const { data, error } = await supabase
      .from('subscribers')
      .select('is_premium')
      .eq('email', email)
      .maybeSingle()

    if (error || !data) return res.status(200).json({ isPremium: false })
    res.setHeader('Cache-Control', 'private, no-store')
    return res.status(200).json({ isPremium: data.is_premium === true })
  } catch (err) {
    console.error('check-premium failed:', err?.message || err)
    return res.status(200).json({ isPremium: false })
  }
}
