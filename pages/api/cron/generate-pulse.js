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
      await alertOwner('No articles for ' + targetCategory, 'No feed items matched this category, so the latest published story stays up.')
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
      await alertOwner('Story generation failed for ' + targetCategory, error || 'No story returned')
      return res.status(502).json({ category: targetCategory, status: 'story generation failed' })
    }

    const generatedAt = new Date().toISOString()
    const archiveRow = {
      article_id: top.id,
      article_title: top.title,
      source: top.source || 'Original publisher',
      source_url: top.link,
      category: targetCategory,
      story: data.story,
      take_email: data.email,
      image_url: top.imageUrl || null,
      published_at: top.pubDate || generatedAt,
      generated_at: generatedAt,
    }

    // Permanent archive first: a newsletter link must never point only to a rotating category row.
    const { error: archiveError } = await supabase
      .from('pulse_articles')
      .upsert(archiveRow, { onConflict: 'article_id' })
    if (archiveError) {
      await alertOwner('Story archive write failed for ' + targetCategory, archiveError.message)
      return res.status(500).json({ category: targetCategory, status: 'archive database error' })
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
        generated_at: generatedAt,
      },
      { onConflict: 'category' }
    )

    if (dbError) {
      await alertOwner('Latest pulse write failed for ' + targetCategory, dbError.message)
      return res.status(500).json({ category: targetCategory, status: 'latest pulse database error' })
    }

    return res.status(200).json({ category: targetCategory, status: 'ok', archived: true })
  } catch (err) {
    await alertOwner('generate-pulse crashed (' + targetCategory + ')', err && err.message ? err.message : String(err))
    return res.status(500).json({ error: 'Pulse generation failed. Check server logs.' })
  }
}
