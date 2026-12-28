const test = require('node:test')
const assert = require('node:assert/strict')
const { isArticleId } = require('../lib/article-id')

test('accepts padded and unpadded story IDs', () => {
  for (const id of ['aHR0cHM6Ly9hLmNvbQ', 'aHR0cHM6Ly9hLmNvbQ=', 'aHR0cHM6Ly9hLmNvbQ==']) assert.equal(isArticleId(id), true, id)
})

test('rejects anything else', () => {
  for (const id of ['', '=', 'ab=cd', 'abc===', '../etc', 'a b', 'a'.repeat(2049), undefined]) assert.equal(isArticleId(id), false, String(id))
})
