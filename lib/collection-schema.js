// Build truthful collection metadata from the items actually rendered on a listing page.
const SITE_URL = 'https://www.pulseaibrief.com'

function buildCollectionSchema({ name, description, path, items }) {
  const list = (items || []).map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    url: item.url,
  }))

  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name,
    description,
    url: `${SITE_URL}${path}`,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: list.length,
      itemListElement: list,
    },
  }
}

// Escape less-than characters so content cannot terminate the JSON-LD script element.
function serializeJsonLd(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}

module.exports = { buildCollectionSchema, serializeJsonLd }
