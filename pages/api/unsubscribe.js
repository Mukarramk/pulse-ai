import { getServerSupabase } from '../../lib/supabase'
import { normalizeEmail, verifyUnsubscribeToken } from '../../lib/email-utils'

// GET  /api/unsubscribe?email=&token=  -> sends the reader to a confirm page (safe against link scanners)
// POST /api/unsubscribe?email=&token=  -> performs the unsubscribe (also used by mail clients' one-click button)
export default async function handler(req, res) {
  const email = normalizeEmail(typeof req.query.email === 'string' ? req.query.email : '')
  const token = typeof req.query.token === 'string' ? req.query.token : ''

  if (!email || !verifyUnsubscribeToken(email, token)) {
    if (req.method === 'GET') return res.redirect(302, '/unsubscribe?invalid=1')
    return res.status(400).json({ error: 'Invalid or expired unsubscribe link' })
  }

  if (req.method === 'GET') {
    return res.redirect(302, `/unsubscribe?email=${encodeURIComponent(email)}&token=${encodeURIComponent(token)}`)
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  try {
    const supabase = getServerSupabase()
    // A paying member who leaves the newsletter keeps their Pro access: we only switch the emails off.
    // Everyone else is erased.
    const { data: row, error: readError } = await supabase.from('subscribers').select('is_premium').eq('email', email).maybeSingle()
    if (readError) throw readError
    const { error } = row && row.is_premium === true
      ? await supabase.from('subscribers').update({ confirmed_at: null }).eq('email', email)
      : await supabase.from('subscribers').delete().eq('email', email)
    if (error) throw error
    return res.status(200).json({ success: true })
  } catch (err) {
    console.error('unsubscribe failed:', err?.message || err)
    return res.status(500).json({ error: 'Could not unsubscribe. Please try again.' })
  }
}
