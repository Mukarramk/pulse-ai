const test = require('node:test')
const assert = require('node:assert')
const Parser = require('rss-parser')
const feeds = require('../data/feeds')
const { fetchAllFeeds } = require('../lib/rss')

test('a Money-only feed never supplies another category', async t => {
  const moneyOnly = feeds.filter(f => f.onlyCategory === 'Money').map(f => f.url)
  assert.strictEqual(moneyOnly.length, 3)
  const pubDate = new Date().toISOString()
  t.mock.method(Parser.prototype, 'parseURL', async url => ({
    items: url !== moneyOnly[0] ? [] : [
      { title: 'Startup raises $5 million in seed round', link: 'https://example.org/a', isoDate: pubDate },
      { title: 'Government policy on AI regulation', link: 'https://example.org/b', isoDate: pubDate },
    ],
  }))
  const items = await fetchAllFeeds()
  assert.deepStrictEqual(items.map(i => [i.category, i.link]), [['Money', 'https://example.org/a']])
})
