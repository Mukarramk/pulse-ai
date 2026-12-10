import { requireCron } from '../../lib/auth'
import { sendDailyNewsletter } from '../../lib/newsletter'

export const config = { maxDuration: 60 }

// Manual trigger for the daily newsletter. Protected by CRON_SECRET:
//   curl -H "Authorization: Bearer $CRON_SECRET" https://your-site/api/send-newsletter
// The response never includes subscriber addresses.
export default async function handler(req, res) {
  if (!requireCron(req, res)) return

  try {
    const result = await sendDailyNewsletter()
    return res.status(result.status === 'ok' || result.status === 'skipped' ? 200 : 207).json(result)
  } catch (err) {
    console.error('send-newsletter failed:', err)
    return res.status(500).json({ error: 'Newsletter send failed. Check server logs.' })
  }
}
