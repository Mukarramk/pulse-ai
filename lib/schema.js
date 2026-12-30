// Shared pieces of the structured data (schema.org) that search engines read.
const { SITE_URL } = require('./site')

// A named writer is a Person; "PulseAI Editorial Desk" and the like are the organisation.
function authorFor(name, fallback = 'PulseAI Editorial Desk') {
  const author = String(name || '').trim() || fallback
  const isOrganisation = /pulse\s?ai|editorial|desk|team/i.test(author)
  return { '@type': isOrganisation ? 'Organization' : 'Person', name: author }
}

const publisher = () => ({
  '@type': 'Organization',
  name: 'PulseAI',
  url: `${SITE_URL}/`,
  logo: { '@type': 'ImageObject', url: `${SITE_URL}/favicon.svg` },
})

// Structured data and social tags need full addresses, not "/images/...".
function absoluteUrl(value, fallback = `${SITE_URL}/og.png`) {
  if (!value) return fallback
  if (/^https?:\/\//i.test(value)) return value
  return `${SITE_URL}${value.startsWith('/') ? '' : '/'}${value}`
}

module.exports = { authorFor, publisher, absoluteUrl }
