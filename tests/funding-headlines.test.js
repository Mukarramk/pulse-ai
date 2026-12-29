const test = require('node:test')
const assert = require('node:assert/strict')
const { normalizeItem } = require('../lib/rss')

const item = title => ({ title, link: 'https://example.com/story', isoDate: '2026-12-16T00:00:00Z' })
const headline = 'Fintech VC Ribbit Capital eyes $1.5B across 3 new funds'

test('keeps a funding headline from a venture feed', () => {
  assert.ok(normalizeItem(item(headline), 'TechCrunch', { fundingFeed: true }))
})

test('still rejects the same headline from a general feed', () => {
  assert.equal(normalizeItem(item(headline), 'The Verge'), null)
})

test('still rejects an unrelated headline from a venture feed', () => {
  assert.equal(normalizeItem(item('How Toyota is betting on a future beyond cars'), 'TechCrunch', { fundingFeed: true }), null)
})
