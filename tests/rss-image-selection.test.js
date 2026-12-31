const test = require('node:test')
const assert = require('node:assert/strict')
const Parser = require('rss-parser')
const feeds = require('../data/feeds')
const {
  fetchAllFeeds,
  normalizeItem,
  extractMetaImage,
  fetchArticleMainImage,
  enrichPublisherImages,
  base64urlEncode,
  base64urlDecode,
} = require('../lib/rss')

const article = 'https://www.eu-startups.com/2026/12/physical-ai-startup-rerun-reportedly-raises-e33-million-as-valuation-nearly-triples/'
const featured = 'https://www.eu-startups.com/wp-content/uploads/2026/12/rerun-featured.jpg'

function mockResponse(html, { status = 200, contentType = 'text/html; charset=utf-8', url = article } = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    url,
    headers: { get: name => name.toLowerCase() === 'content-type' ? contentType : null },
    body: null,
    async text() { return html },
  }
}

test('metadata extraction prefers Open Graph and resolves relative image URLs', () => {
  const html = '<meta name="twitter:image" content="/twitter-card.jpg"><meta property="og:image" content="/featured.jpg?width=1200&amp;quality=85">'
  assert.equal(extractMetaImage(html, article), 'https://www.eu-startups.com/featured.jpg?width=1200&quality=85')
})


test('article body first image takes priority over social metadata and uses the largest original srcset', () => {
  const html = [
    '<meta property="og:image" content="/social-card.jpg">',
    '<div class="entry-content">',
    '<p>Story begins</p>',
    '<img class="wp-image-123" src="/first-thumb.jpg" srcset="/first-thumb.jpg 300w, /first-original.jpg 1600w">',
    '<img src="/second-image.jpg">',
    '</div>',
  ].join('')
  assert.equal(extractMetaImage(html, article), 'https://www.eu-startups.com/first-original.jpg')
})

test('metadata extraction supports reversed attributes and rejects unsafe or insecure image URLs', () => {
  assert.equal(extractMetaImage('<meta content="http://www.eu-startups.com/cover.jpg" property="og:image">', article), 'https://www.eu-startups.com/cover.jpg')
  assert.equal(extractMetaImage('<meta property="og:image" content="javascript:alert(1)">', article), null)
  assert.equal(extractMetaImage('<meta property="og:image" content="http://images.example.org/cover.jpg">', article), null)
})

test('publisher page fetch is restricted to the EU-Startups HTTPS host and reads its featured image', async t => {
  const originalFetch = globalThis.fetch
  t.after(() => { globalThis.fetch = originalFetch })
  globalThis.fetch = async () => mockResponse('<meta property="og:image" content="' + featured + '">')
  assert.equal(await fetchArticleMainImage(article), featured)
  assert.equal(await fetchArticleMainImage('https://example.org/story'), null)
})

test('publisher metadata failure preserves the existing RSS image fallback', async () => {
  const items = [
    { link: article, imageUrl: 'https://www.eu-startups.com/rss-fallback.jpg' },
    { link: 'https://example.org/other', imageUrl: 'https://example.org/rss.jpg' },
  ]
  const calls = []
  await enrichPublisherImages(items, async url => { calls.push(url); return null })
  assert.deepEqual(calls, [article])
  assert.equal(items[0].imageUrl, 'https://www.eu-startups.com/rss-fallback.jpg')
  assert.equal(items[1].imageUrl, 'https://example.org/rss.jpg')
})

test('publisher metadata replaces the RSS inline image for the selected story', async () => {
  const items = [{ link: article, imageUrl: 'https://www.eu-startups.com/inline-chart.jpg' }]
  await enrichPublisherImages(items, async () => featured)
  assert.equal(items[0].imageUrl, featured)
})

test('only the 12 newest allowlisted publisher articles are fetched', async () => {
  const items = Array.from({ length: 15 }, (_, i) => ({
    link: 'https://www.eu-startups.com/story-' + i,
    imageUrl: 'https://www.eu-startups.com/rss-' + i + '.jpg',
  }))
  const calls = []
  await enrichPublisherImages(items, async url => { calls.push(url); return null })
  assert.equal(calls.length, 12)
  assert.deepEqual(calls, items.slice(0, 12).map(item => item.link))
})

test('publisher redirects and non-HTML responses are rejected', async t => {
  const originalFetch = globalThis.fetch
  t.after(() => { globalThis.fetch = originalFetch })
  globalThis.fetch = async () => mockResponse('<meta property="og:image" content="' + featured + '">', { status: 302 })
  assert.equal(await fetchArticleMainImage(article), null)
  globalThis.fetch = async () => mockResponse('<meta property="og:image" content="' + featured + '">', { contentType: 'application/json' })
  assert.equal(await fetchArticleMainImage(article), null)
})


test('fetchAllFeeds uses publisher metadata for the EU-Startups lead story', async t => {
  const originalFetch = globalThis.fetch
  t.after(() => { globalThis.fetch = originalFetch })
  const euFeed = feeds.find(feed => feed.title === 'EU-Startups')
  assert.ok(euFeed)
  t.mock.method(Parser.prototype, 'parseURL', async url => url === euFeed.url ? ({
    title: 'EU-Startups',
    items: [{
      title: 'Physical AI startup raises €33 million in funding round',
      link: article,
      isoDate: '2026-12-30T12:00:00Z',
      image: 'https://www.eu-startups.com/inline-chart.jpg',
    }],
  }) : ({ items: [] }))
  globalThis.fetch = async () => mockResponse('<meta property="og:image" content="' + featured + '">')
  const stories = await fetchAllFeeds()
  const selected = stories.find(item => item.link === article)
  assert.ok(selected)
  assert.equal(selected.imageUrl, featured)
})

test('normalized article IDs remain reversible for links containing slashes and query strings', () => {
  const item = normalizeItem({
    title: 'AI startup raises funding for autonomous robots',
    link: 'https://example.org/a/b?x=1&y=2',
    isoDate: '2026-12-30T12:00:00Z',
  }, 'Example')
  assert.ok(item)
  assert.equal(base64urlDecode(item.id), item.link)
  assert.equal(base64urlDecode(base64urlEncode(item.link)), item.link)
})
