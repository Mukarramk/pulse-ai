import { requireCron } from '../../../lib/auth'
import { getServerSupabase } from '../../../lib/supabase'
import { fetchAllFeeds } from '../../../lib/rss'
import { rewriteArticle } from '../../../lib/gemini'
import { alertOwner } from '../../../lib/alert'

export const config = { maxDuration: 60 }

const CATEGORIES = ['Models', 'Tools', 'Money', 'Policy']

// One category per call to stay inside the serverless time limit. See vercel.json.
export default async function handler(req, res) {
  if (!requireCron(req, res)) return

  const targetCategory = typeof req.query.category === 'string' ? req.query.category : 'Models'
  if (!CATEGORIES.includes(targetCategory)) {
    return res.status(400).json({ error: 'Invalid category' })
  }

  try {
    const supabase = getServerSupabase()
    const articles = await fetchAllFeeds()
    const candidates = articles.filter(a => a.category === targetCategory)

    if (candidates.length === 0) {
      await alertOwner(`No articles for ${targetCategory}`, 'No feed items matched this category, so yesterday\'s take stays up.')
      return res.status(200).json({ category: targetCategory, status: 'no articles found' })
    }

    const top = candidates[0]
    const { data, error } = await rewriteArticle({
      title: top.title,
      content: top.content,
      category: targetCategory,
      source: top.source,
    })

    if (error || !data) {
      await alertOwner(`Gemini failed for ${targetCategory}`, error)
      return res.status(502).json({ category: targetCategory, status: 'summary generation failed' })
    }

    const { error: dbError } = await supabase.from('pulse_takes').upsert(
      {
        category: targetCategory,
        article_id: top.id,
        article_title: top.title,
        article_link: top.link,
        source: top.source,
        take: data.engineer,
        take_engineer: data.engineer,
        take_pm: data.pm,
        take_founder: data.founder,
        take_email: data.email,
        image_url: top.imageUrl || null,
        generated_at: new Date().toISOString(),
      },
      { onConflict: 'category' }
    )

    if (dbError) {
      await alertOwner(`Database write failed for ${targetCategory}`, dbError.message)
      return res.status(500).json({ category: targetCategory, status: 'database error' })
    }

    return res.status(200).json({ category: targetCategory, status: 'ok' })
  } catch (err) {
    await alertOwner(`generate-pulse crashed (${targetCategory})`, err?.message || String(err))
    return res.status(500).json({ error: 'Pulse generation failed. Check server logs.' })
  }
}
