const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { cleanImageUrl, sizedImage, responsiveImage, webpCopy, WEBP_COPIES } = require('../lib/images')

const verge = 'https://platform.theverge.com/a.jpg?quality=90&#038;strip=all'
const rerun = 'http://www.eu-startups.com/wp-content/uploads/2026/12/chart-bar-26-1-300x177.png'

test('decodes escaped ampersands so query parameters survive', () => {
  assert.equal(cleanImageUrl(verge), 'https://platform.theverge.com/a.jpg?quality=90&strip=all')
  assert.equal(cleanImageUrl('https://x.org/a.jpg?a=1&amp;#038;b=2&amp;c=3'), 'https://x.org/a.jpg?a=1&b=2&c=3')
  assert.equal(cleanImageUrl(null), null)
})

test('upgrades the EU-Startups lead image to HTTPS without rewriting other HTTP hosts', () => {
  assert.equal(
    cleanImageUrl(rerun),
    'https://www.eu-startups.com/wp-content/uploads/2026/12/chart-bar-26-1-300x177.png'
  )
  assert.equal(cleanImageUrl('http://images.example.org/a.jpg'), 'http://images.example.org/a.jpg')
  assert.equal(
    cleanImageUrl('http://eu-startups.com/a.jpg'),
    'https://eu-startups.com/a.jpg'
  )
})

test('resizes only hosts that support it', () => {
  assert.equal(new URL(sizedImage(verge, 640)).searchParams.get('w'), '640')
  assert.equal(new URL(sizedImage(verge, 640)).searchParams.get('strip'), 'all')
  assert.equal(sizedImage('https://x.org/a.jpg', 640), 'https://x.org/a.jpg')
  assert.match(responsiveImage(verge, [360, 640], '100vw').srcSet, /360w, .*640w$/)
  assert.deepEqual(responsiveImage('https://x.org/a.jpg', [360, 640], '100vw'), { src: 'https://x.org/a.jpg' })
})

test('every listed WebP copy exists', () => {
  for (const path of WEBP_COPIES) assert.ok(fs.existsSync('public' + decodeURI(webpCopy(path))), path)
  assert.equal(webpCopy('/images/other.png'), null)
})
