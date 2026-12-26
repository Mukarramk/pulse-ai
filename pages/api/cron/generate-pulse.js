import { createHash } from 'crypto'
import { requireCron } from '../../../lib/auth'
import { getServerSupabase } from '../../../lib/supabase'
import { fetchAllFeeds, fetchSourceMaterial } from '../../../lib/rss'
import { rewriteArticle, verifyArticle, cleanSourceContent, GEMINI_MODEL } from '../../../lib/gemini'
import { alertOwner } from '../../../lib/alert'

export const config = { maxDuration: 60 }

const CATEGORIES = ['Models', 'Tools', 'Money', 'Policy']
const INSUFFICIENT_SOURCE_ERROR = 'Source feed content is too short for a reliable full story'
const MAX_SOURCE_AGE_MS = 48 * 60 * 60 * 1000
const FUTURE_DATE_TOLERANCE_MS = 5 * 60 * 1000
const DUPLICATE_LOOKBACK_MS = 30 * 24 * 60 * 60 * 1000
const SOURCE_DAILY_LIMIT = 2
const MIN_SOURCE_WORDS = 180
const MAX_CANDIDATES_TO_TRY = 2

const STOPWORDS = new Set(['a', 'an', 'and', 'are', 'as', 'at', 'by', 'for', 'from', 'in', 'into', 'is', 'its', 'of', 'on', 'or', 'the', 'to', 'with', 'will', 'how', 'why', 'what', 'after', 'over', 'new'])

function titleTokens(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(token => token && !STOPWORDS.has(token))
}

function titleSimilarity(left, right) {
  const a = new Set(titleTokens(left))
  const b = new Set(titleTokens(right))
  if (!a.size || !b.size) return 0
  let intersection = 0
  for (const token of a) if (b.has(token)) intersection += 1
  return intersection / (a.size + b.size - intersection)
}

function isFresh(pubDate, nowMs) {
  if (!pubDate) return false
  const timestamp = new Date(pubDate).getTime()
  if (!Number.isFinite(timestamp)) return false
  const age = nowMs - timestamp
  return age >= -FUTURE_DATE_TOLERANCE_MS && age <= MAX_SOURCE_AGE_MS
}

function publisherKey(url, fallback) {
  try { return new URL(url).hostname.toLowerCase().replace(/^www\./, '') } catch (_) { return String(fallback || '').toLowerCase() }
}

function isNearDuplicate(candidate, recent) {
  return recent.some(item =>
    item.article_id === candidate.id ||
    titleSimilarity(item.article_title, candidate.title) >= 0.72
  )
}

// One category per call to stay inside the serverless time limit.
export default async function handler(req, res) {
  if (!requireCron(req, res)) return

  const targetCategory = typeof req.query.category === 'string' ? req.query.category : 'Models'
  if (!CATEGORIES.includes(targetCategory)) {
    return res.status(400).json({ error: 'Invalid category' })
  }

  try {
    const supabase = getServerSupabase()
    const now = Date.now()
    const duplicateSince = new Date(now - DUPLICATE_LOOKBACK_MS).toISOString()
    const sourceWindowSince = new Date(now - 24 * 60 * 60 * 1000).toISOString()

    const [feedResult, recentResult] = await Promise.all([
      fetchAllFeeds(),
      supabase.from('pulse_articles')
        .select('article_id, article_title, source, source_url, generated_at')
        .gte('generated_at', duplicateSince)
        .order('generated_at', { ascending: false })
        .limit(500)
    ])

    if (recentResult.error) throw new Error('Recent story lookup failed: ' + recentResult.error.message)
    const feedItems = feedResult.items || []
    const feedHealth = feedResult.feedHealth || []
    const failedFeedCount = feedHealth.filter(feed => feed.status !== 'ok').length
    const healthyFeedCount = feedHealth.length - failedFeedCount
    const recent = recentResult.data || []
    const recentIds = new Set(recent.map(item => item.article_id))
    const recentSourceCounts = new Map()
    for (const item of recent) {
      if (!item.source || !item.generated_at || new Date(item.generated_at).getTime() < new Date(sourceWindowSince).getTime()) continue
      const key = publisherKey(item.source_url, item.source)
      recentSourceCounts.set(key, (recentSourceCounts.get(key) || 0) + 1)
    }

    const candidates = feedItems
      .filter(item => item.category === targetCategory && isFresh(item.pubDate, now))
      .sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate))

    const skipped = []
    let selected = null
    let data = null
    let verificationDetails = null
    let selectedSourceContent = null
    let selectedSourceFetchedAt = null
    let selectedSourceFetchMethod = null
    let selectedSourceWordCount = 0
    let selectedSourceImageUrls = []
    let attemptedCandidates = 0

    for (const candidate of candidates) {
      if (recentIds.has(candidate.id) || isNearDuplicate(candidate, recent)) {
        skipped.push({ headline: candidate.title, publisher: candidate.source, reason: 'duplicate or recently published' })
        continue
      }

      const sourceKey = publisherKey(candidate.link, candidate.source)
      if (sourceKey && (recentSourceCounts.get(sourceKey) || 0) >= SOURCE_DAILY_LIMIT) {
        skipped.push({ headline: candidate.title, publisher: candidate.source, reason: 'publisher diversity limit reached' })
        continue
      }

      if (attemptedCandidates >= MAX_CANDIDATES_TO_TRY) break
      attemptedCandidates += 1

      const sourceMaterial = await fetchSourceMaterial(candidate)
      const cleanedSource = cleanSourceContent(sourceMaterial.content)
      const sourceWordCount = cleanedSource.split(/\s+/).filter(Boolean).length
      if (sourceWordCount < MIN_SOURCE_WORDS) {
        skipped.push({
          headline: candidate.title,
          publisher: candidate.source || 'Unknown publisher',
          source_words: sourceWordCount,
          reason: 'source material below minimum word count',
          source_fetch_error: sourceMaterial.error || null
        })
        continue
      }

      const result = await rewriteArticle({
        title: candidate.title,
        content: sourceMaterial.content,
        category: targetCategory,
        source: candidate.source,
        sourceKind: candidate.sourceKind
      })

      if (result.error === INSUFFICIENT_SOURCE_ERROR) {
        skipped.push({ headline: candidate.title, publisher: candidate.source, reason: result.error })
        continue
      }

      if (result.error || !result.data) {
        await alertOwner('Story generation failed for ' + targetCategory, {
          headline: candidate.title,
          publisher: candidate.source || 'Unknown publisher',
          source_words: sourceWordCount,
          error: result.error || 'No story returned',
          earlier_candidates_skipped: skipped
        })
        return res.status(502).json({ category: targetCategory, status: 'story generation failed' })
      }

      const verification = await verifyArticle({
        title: candidate.title,
        content: sourceMaterial.content,
        story: result.data.story,
        sourceKind: candidate.sourceKind
      })
      if (verification.error) {
        await alertOwner('Source verification unavailable for ' + targetCategory, {
          headline: candidate.title,
          publisher: candidate.source || 'Unknown publisher',
          error: verification.error,
          message: 'Publishing stopped because claim-level verification could not complete.'
        })
        return res.status(502).json({ category: targetCategory, status: 'verification unavailable' })
      }
      if (!verification.passed) {
        skipped.push({
          headline: candidate.title,
          publisher: candidate.source || 'Unknown publisher',
          reason: 'claim-level evidence verification failed',
          claims_checked: verification.data?.evidence_checks_total || 0,
          issues: verification.data?.issues || []
        })
        continue
      }

      selected = candidate
      data = result.data
      verificationDetails = verification.data
      selectedSourceContent = sourceMaterial.content
      selectedSourceFetchedAt = sourceMaterial.fetchedAt
      selectedSourceFetchMethod = sourceMaterial.method
      selectedSourceWordCount = sourceWordCount
      selectedSourceImageUrls = Array.isArray(sourceMaterial.imageUrls) ? sourceMaterial.imageUrls.slice(0, 3) : []
      break
    }

    if (!selected || !data) {
      const details = {
        message: 'No sufficiently fresh, original and well-supported story was available. The existing latest story was left unchanged.',
        fresh_candidates: candidates.length,
        skipped_candidates: skipped.length,
        attempted_candidates: attemptedCandidates,
        feed_sources_healthy: healthyFeedCount,
        feed_sources_failed: failedFeedCount,
        feed_health: feedHealth,
        skipped
      }
      await alertOwner('No new publishable story for ' + targetCategory, details)
      return res.status(200).json({
        category: targetCategory,
        status: 'no new publishable story',
        fresh_candidates: candidates.length,
        skipped_candidates: skipped.length,
        feed_sources_healthy: healthyFeedCount,
        feed_sources_failed: failedFeedCount
      })
    }

    const generatedAt = new Date().toISOString()
    const sourceExcerpt = cleanSourceContent(selectedSourceContent)
    const sourceContentHash = createHash('sha256').update(sourceExcerpt).digest('hex')
    const imageUrls = selectedSourceImageUrls.length ? selectedSourceImageUrls : (Array.isArray(selected.imageUrls) ? selected.imageUrls.slice(0, 3) : (selected.imageUrl ? [selected.imageUrl] : []))
    const heroImage = imageUrls[0] || selected.imageUrl || null

    const archiveRow = {
      article_id: selected.id,
      article_title: selected.title,
      source: selected.source || 'Original publisher',
      source_url: selected.link,
      category: targetCategory,
      story: data.story,
      take_email: data.email,
      image_url: heroImage,
      image_urls: imageUrls,
      source_excerpt: sourceExcerpt,
      source_content_hash: sourceContentHash,
      source_fetched_at: selectedSourceFetchedAt,
      source_fetch_method: selectedSourceFetchMethod,
      source_word_count: selectedSourceWordCount,
      verification_status: 'passed',
      verification_details: verificationDetails,
      generation_model: GEMINI_MODEL,
      published_at: selected.pubDate,
      generated_at: generatedAt
    }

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
        image_url: heroImage,
        image_urls: imageUrls,
        generated_at: generatedAt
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
      image_count: imageUrls.length,
      skipped_candidates: skipped.length,
      attempted_candidates: attemptedCandidates,
      feed_sources_healthy: healthyFeedCount,
      feed_sources_failed: failedFeedCount
    })
  } catch (err) {
    await alertOwner('generate-pulse crashed (' + targetCategory + ')', err && err.message ? err.message : String(err))
    return res.status(500).json({ error: 'Pulse generation failed. Check server logs.' })
  }
}
