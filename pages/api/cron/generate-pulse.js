import { requireCron } from '../../../lib/auth'
import { getServerSupabase } from '../../../lib/supabase'
import { fetchAllFeeds } from '../../../lib/rss'
import { rewriteArticle, cleanSourceContent } from '../../../lib/gemini'
import { alertOwner } from '../../../lib/alert'
import { selectFreshCandidates } from '../../../lib/freshness'

export const config = { maxDuration: 60 }

const CATEGORIES = ['Models', 'Tools', 'Money', 'Policy']
const INSUFFICIENT_SOURCE_ERROR = 'Source feed content is too short for a reliable full story'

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

    // Never replace the live story with an older one, or publish one the newsletter gate would reject.
    const { data: currentTake, error: takeError } = await supabase
      .from('pulse_takes')
      .select('article_id')
      .eq('category', targetCategory)
      .maybeSingle()
    if (takeError) throw new Error('pulse_takes lookup failed: ' + takeError.message)

    let currentPublishedAt = null
    if (currentTake?.article_id) {
      const { data: currentStory, error: currentError } = await supabase
        .from('pulse_articles')
        .select('published_at')
        .eq('article_id', currentTake.article_id)
        .maybeSingle()
      if (currentError) throw new Error('pulse_articles lookup failed: ' + currentError.message)
      currentPublishedAt = currentStory?.published_at || null
    }

    const fresh = selectFreshCandidates(candidates, currentPublishedAt)
    if (fresh.length === 0) {
      await alertOwner('No fresh story for ' + targetCategory, 'No feed item is both under 72 hours old and newer than the live story, so the live story was left unchanged.')
      return res.status(200).json({ category: targetCategory, status: 'no fresh source material' })
    }

    // Feeds arrive newest-first. Skip thin excerpts and try the next candidate
    // rather than letting one incomplete RSS item block the whole category.
    const skipped = []
    let selected = null
    let data = null

    for (const candidate of fresh) {
      const sourceLength = cleanSourceContent(candidate.content).length
      const result = await rewriteArticle({
        title: candidate.title,
        content: candidate.content,
        category: targetCategory,
        source: candidate.source,
      })

      if (result.error === INSUFFICIENT_SOURCE_ERROR) {
        skipped.push({
          headline: candidate.title,
          publisher: candidate.source || 'Unknown publisher',
          cleaned_source_characters: sourceLength,
          reason: result.error,
        })
        continue
      }

      if (result.error || !result.data) {
        await alertOwner(
          'Story generation failed for ' + targetCategory,
          {
            headline: candidate.title,
            publisher: candidate.source || 'Unknown publisher',
            cleaned_source_characters: sourceLength,
            error: result.error || 'No story returned',
            earlier_candidates_skipped: skipped,
          }
        )
        return res.status(502).json({ category: targetCategory, status: 'story generation failed' })
      }

      selected = candidate
      data = result.data
      break
    }

    if (!selected || !data) {
      await alertOwner(
        'No usable source material for ' + targetCategory,
        {
          message: 'All matching RSS candidates were too short to support a reliable full story. The existing latest story was left unchanged.',
          candidates_checked: skipped,
        }
      )
      return res.status(200).json({
        category: targetCategory,
        status: 'no sufficiently detailed source material',
        candidates_checked: skipped.length,
      })
    }

    const generatedAt = new Date().toISOString()
    const archiveRow = {
      article_id: selected.id,
      article_title: selected.title,
      source: selected.source || 'Original publisher',
      source_url: selected.link,
      category: targetCategory,
      story: data.story,
      take_email: data.email,
      image_url: selected.imageUrl || null,
      published_at: selected.pubDate || generatedAt,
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
        article_id: selected.id,
        article_title: selected.title,
        article_link: selected.link,
        source: selected.source,
        take: data.engineer,
        take_engineer: data.engineer,
        take_pm: data.pm,
        take_founder: data.founder,
        take_email: data.email,
        image_url: selected.imageUrl || null,
        generated_at: generatedAt,
      },
      { onConflict: 'category' }
    )

    if (dbError) {
      await alertOwner('Latest pulse write failed for ' + targetCategory, dbError.message)
      return res.status(500).json({ category: targetCategory, status: 'latest pulse database error' })
    }

    return res.status(200).json({
      category: targetCategory,
      status: 'ok',
      archived: true,
      source: selected.source,
      headline: selected.title,
      skipped_candidates: skipped.length,
    })
  } catch (err) {
    await alertOwner('generate-pulse crashed (' + targetCategory + ')', err && err.message ? err.message : String(err))
    return res.status(500).json({ error: 'Pulse generation failed. Check server logs.' })
  }
}
