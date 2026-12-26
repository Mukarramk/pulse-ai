import { requireCron } from '../../../lib/auth'
import { sendDailyNewsletter } from '../../../lib/newsletter'
import { alertOwner } from '../../../lib/alert'

export const config = { maxDuration: 60 }

export default async function handler(req, res) {
  if (!requireCron(req, res)) return

  try {
    const result = await sendDailyNewsletter()
    if (result.status === 'partial' || result.status === 'failed' || (result.status === 'skipped' && /stale/.test(result.reason || ''))) {
      await alertOwner('Daily newsletter problem', result)
    }
    return res.status(200).json(result)
  } catch (err) {
    await alertOwner('Daily newsletter crashed', err?.message || String(err))
    return res.status(500).json({ error: 'Newsletter send failed. Check server logs.' })
  }
}
