import { requireCron } from '../../../lib/auth'
import { getServerSupabase } from '../../../lib/supabase'
import {
  validateNewsletterApproval,
  validateNewsletterSender,
  validatePulsePublication,
} from '../../../lib/publication-quality'
import { sendDailyNewsletter } from '../../../lib/newsletter'
import { alertOwner } from '../../../lib/alert'

export const config = { maxDuration: 60 }

export default async function handler(req, res) {
  if (!requireCron(req, res)) return

  try {
    // Check source publication dates as well as generation timestamps. RSS can resurface
    // old stories, and a recently generated summary is not necessarily current news.
    const supabase = getServerSupabase()
    const { data: takes, error: takesError } = await supabase
      .from('pulse_takes')
      .select('category, article_id, generated_at')
    if (takesError) throw new Error('pulse_takes preflight failed: ' + takesError.message)

    const articleIds = [...new Set((takes || []).map(take => take.article_id).filter(Boolean))]
    let archivedStories = []
    if (articleIds.length) {
      const { data, error } = await supabase
        .from('pulse_articles')
        .select('article_id, published_at, generated_at')
        .in('article_id', articleIds)
      if (error) throw new Error('pulse_articles preflight failed: ' + error.message)
      archivedStories = data || []
    }

    const quality = validatePulsePublication(takes || [], archivedStories)
    if (!quality.ok) {
      await alertOwner('Daily newsletter blocked by publication quality gate', quality)
      return res.status(200).json({ status: 'skipped', ...quality })
    }

    // Never use Resend's onboarding test sender for the subscriber list.
    const sender = validateNewsletterSender(process.env.NEWSLETTER_FROM)
    if (!sender.ok) {
      await alertOwner('Daily newsletter blocked: sender configuration', sender)
      return res.status(200).json({ status: 'skipped', ...sender })
    }

    // Standing auto-send is an explicit production feature flag. If disabled,
    // the existing date-scoped approval remains mandatory.
    const autoSendEnabled = process.env.PULSEAI_NEWSLETTER_AUTO_SEND === 'true'
    const approval = validateNewsletterApproval(
      process.env.PULSEAI_NEWSLETTER_APPROVED_DATE,
      Date.now(),
      autoSendEnabled
    )
    if (!approval.ok) {
      await alertOwner('Daily newsletter awaiting editorial approval', approval)
      return res.status(200).json({ status: 'skipped', ...approval })
    }

    const result = await sendDailyNewsletter()
    if (result.status === 'partial' || result.status === 'skipped') {
      await alertOwner('Daily newsletter problem', result)
    }
    return res.status(200).json({ ...result, approvalMode: approval.mode })
  } catch (err) {
    await alertOwner('Daily newsletter crashed', err?.message || String(err))
    return res.status(500).json({ error: 'Newsletter send failed. Check server logs.' })
  }
}
