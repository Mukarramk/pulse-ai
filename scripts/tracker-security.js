const DEFAULT_MAX_URL_LENGTH = 2048

function isAllowedHttpsUrl(value, hosts) {
  if (typeof value !== 'string' || value.length === 0 || value.length > DEFAULT_MAX_URL_LENGTH) return false
  try {
    const url = new URL(value)
    return url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      (!url.port || url.port === '443') &&
      hosts.includes(url.hostname.toLowerCase())
  } catch {
    return false
  }
}

function isStrictDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value + 'T00:00:00.000Z')
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

function isIsoDateTime(value) {
  if (typeof value !== 'string' || !/^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$/.test(value)) return false
  const date = new Date(value)
  return Number.isFinite(date.getTime()) && date.toISOString() === value
}

function canonicalUrl(value) {
  const url = new URL(value)
  url.hash = ''
  while (url.pathname.length > 1 && url.pathname.endsWith('/')) {
    url.pathname = url.pathname.slice(0, -1)
  }
  return url.toString()
}

function parsePublishedDate(value) {
  if (value === undefined || value === null || value === '') return null
  if (typeof value !== 'string') return undefined
  if (/^\d{4}-\d{2}-\d{2}$/.test(value) && !isStrictDate(value)) return undefined
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return undefined
  return date
}

module.exports = { isAllowedHttpsUrl, isStrictDate, isIsoDateTime, canonicalUrl, parsePublishedDate }
