const test = require('node:test')
const assert = require('node:assert')
const { authorFor, absoluteUrl } = require('../lib/schema')
const { excerpt } = require('../lib/format')

test('named writers are people, the desk is the organisation', () => {
  assert.strictEqual(authorFor('Mukarram')['@type'], 'Person')
  assert.strictEqual(authorFor('Vanita Ghumnani')['@type'], 'Person')
  assert.strictEqual(authorFor('PulseAI Editorial Desk')['@type'], 'Organization')
  assert.strictEqual(authorFor('')['@type'], 'Organization')
})

test('image addresses are made absolute', () => {
  assert.match(absoluteUrl('/images/a.png'), /^https:\/\/.+\/images\/a\.png$/)
  assert.strictEqual(absoluteUrl('https://x.test/a.png'), 'https://x.test/a.png')
})

test('descriptions are never cut mid-word', () => {
  const text = 'word '.repeat(100)
  assert.ok(excerpt(text).length <= 161)
  assert.match(excerpt(text), /word…$/)
  assert.strictEqual(excerpt('Short one.'), 'Short one.')
})
