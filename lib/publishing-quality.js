const MAX_SOURCE_AGE_MS = 48 * 60 * 60 * 1000
const FUTURE_DATE_TOLERANCE_MS = 5 * 60 * 1000

function isFresh(pubDate, nowMs = Date.now()) {
  if (!pubDate) return false
  const timestamp = new Date(pubDate).getTime()
  if (!Number.isFinite(timestamp)) return false
  const age = nowMs - timestamp
  return age >= -FUTURE_DATE_TOLERANCE_MS && age <= MAX_SOURCE_AGE_MS
}

module.exports = { isFresh, MAX_SOURCE_AGE_MS, FUTURE_DATE_TOLERANCE_MS }
