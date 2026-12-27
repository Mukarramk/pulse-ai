const REQUIRED_CATEGORIES = ['Models', 'Tools', 'Money', 'Policy']
const MAX_TAKE_AGE_MS = 26 * 60 * 60 * 1000
const MAX_STORY_AGE_MS = 72 * 60 * 60 * 1000
const MAX_FUTURE_SKEW_MS = 15 * 60 * 1000

function indiaDateKey(now = Date.now()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]))
  return values.year + '-' + values.month + '-' + values.day
}

/** A date-scoped approval prevents an earlier approval carrying into another edition. */
function validateNewsletterApproval(approvedDate, now = Date.now()) {
  const publicationDate = indiaDateKey(now)
  if (approvedDate !== publicationDate) {
    return {
      ok: false,
      reason: 'editorial approval required for ' + publicationDate,
      publicationDate,
    }
  }
  return { ok: true, publicationDate }
}

/**
 * Fail closed before sending the daily edition.
 * A fresh generation timestamp is not proof that the underlying story is current:
 * the RSS feed may have resurfaced an old article or a category cron may have failed.
 */
function validatePulsePublication(takes, archivedStories, now = Date.now()) {
  if (!Array.isArray(takes) || takes.length === 0) {
    return { ok: false, reason: 'missing pulse data', missingCategories: REQUIRED_CATEGORIES }
  }

  const byCategory = new Map()
  for (const take of takes) {
    if (!take || !REQUIRED_CATEGORIES.includes(take.category)) continue
    if (byCategory.has(take.category)) {
      return { ok: false, reason: 'duplicate category data', duplicateCategory: take.category }
    }
    byCategory.set(take.category, take)
  }

  const missingCategories = REQUIRED_CATEGORIES.filter(category => !byCategory.has(category))
  if (missingCategories.length) {
    return { ok: false, reason: 'incomplete category coverage', missingCategories }
  }

  const storyById = new Map(
    (Array.isArray(archivedStories) ? archivedStories : [])
      .filter(story => story && story.article_id)
      .map(story => [story.article_id, story])
  )
  const staleCategories = []
  const unverifiableCategories = []

  for (const category of REQUIRED_CATEGORIES) {
    const take = byCategory.get(category)
    const generatedAt = Date.parse(take.generated_at || '')
    if (!Number.isFinite(generatedAt) ||
        now - generatedAt > MAX_TAKE_AGE_MS ||
        generatedAt > now + MAX_FUTURE_SKEW_MS) {
      staleCategories.push(category)
      continue
    }

    const story = storyById.get(take.article_id)
    if (!story) {
      unverifiableCategories.push(category)
      continue
    }

    const publishedAt = Date.parse(story.published_at || story.generated_at || '')
    if (!Number.isFinite(publishedAt)) {
      unverifiableCategories.push(category)
      continue
    }
    if (now - publishedAt > MAX_STORY_AGE_MS || publishedAt > now + MAX_FUTURE_SKEW_MS) {
      staleCategories.push(category)
    }
  }

  if (staleCategories.length || unverifiableCategories.length) {
    return {
      ok: false,
      reason: 'stale or unverifiable source stories',
      staleCategories,
      unverifiableCategories,
    }
  }

  return { ok: true, categories: REQUIRED_CATEGORIES }
}

module.exports = {
  REQUIRED_CATEGORIES,
  MAX_TAKE_AGE_MS,
  MAX_STORY_AGE_MS,
  indiaDateKey,
  validateNewsletterApproval,
  validatePulsePublication,
}
