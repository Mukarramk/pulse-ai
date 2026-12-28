const { MAX_STORY_AGE_MS } = require('./publication-quality')

const MAX_FUTURE_SKEW_MS = 15 * 60 * 1000

/**
 * Feed items worth publishing: dated, inside the same age limit the newsletter gate
 * enforces, and newer than the story already live in that category.
 */
function selectFreshCandidates(candidates, currentPublishedAt, now = Date.now()) {
  const current = Date.parse(currentPublishedAt || '')
  return candidates.filter(item => {
    const published = Date.parse(item.pubDate || '')
    if (!Number.isFinite(published)) return false
    if (now - published > MAX_STORY_AGE_MS || published > now + MAX_FUTURE_SKEW_MS) return false
    return !Number.isFinite(current) || published > current
  })
}

module.exports = { selectFreshCandidates }
