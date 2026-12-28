import { requireCron } from '../../../lib/auth'
import { sendMonthlyEditorial } from '../../../lib/editorial-newsletter'
import { alertOwner } from '../../../lib/alert'

export const config = { maxDuration: 60 }

export default async function handler(req, res) {
  if (!requireCron(req, res)) return
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const slug = typeof req.body?.slug === 'string' ? req.body.slug : ''
  if (!/^[a-z0-9][a-z0-9-_]*$/i.test(slug)) {
    return res.status(400).json({ error: 'A valid editorial slug is required' })
  }

  try {
    const result = await sendMonthlyEditorial(slug)
    if (result.status !== 'ok') await alertOwner('PulseAI monthly editorial email issue', result)
    return res.status(result.status === 'ok' || result.status === 'skipped' ? 200 : 207).json(result)
  } catch (error) {
    await alertOwner('PulseAI monthly editorial email blocked', error?.message || String(error))
    return res.status(500).json({ error: 'Editorial email blocked. Check server logs and send ledger.' })
  }
}
