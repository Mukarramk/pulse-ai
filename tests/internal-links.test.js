const test = require('node:test')
const assert = require('node:assert')
const { allPieces, getRelated, getTopicPieces } = require('../lib/related')
const { TOPIC_PIECES } = require('../lib/topics')

const hrefs = allPieces().map(p => p.href)

test('every piece listed under a topic exists', () => {
  for (const href of Object.values(TOPIC_PIECES).flat()) assert.ok(hrefs.includes(href), href)
})

test('every piece belongs to a topic', () => {
  const listed = new Set(Object.keys(TOPIC_PIECES).flatMap(topic => getTopicPieces(topic).map(p => p.href)))
  assert.deepStrictEqual(hrefs.filter(h => !listed.has(h) && h !== '/blog/welcome-to-pulseai'), [])
})

test('every piece is suggested by at least one other page', () => {
  const linked = new Set(hrefs.flatMap(h => getRelated(h).map(p => p.href)))
  assert.deepStrictEqual(hrefs.filter(h => !linked.has(h)), [])
})

test('a page never suggests itself or repeats a link', () => {
  for (const href of hrefs) {
    const links = getRelated(href).map(p => p.href)
    assert.strictEqual(links.length, 3)
    assert.strictEqual(new Set(links).size, 3)
    assert.ok(!links.includes(href))
  }
})
