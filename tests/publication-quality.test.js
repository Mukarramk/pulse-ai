const test = require('node:test')
const assert = require('node:assert/strict')
const { validatePulsePublication } = require('../lib/publication-quality')

const NOW = Date.parse('2026-12-28T03:00:00.000Z')
const categories = ['Models', 'Tools', 'Money', 'Policy']

function fixture({ staleCategory = null, missingCategory = null, missingArchiveCategory = null, staleTakeCategory = null } = {}) {
  const takes = categories
    .filter(category => category !== missingCategory)
    .map(category => ({
      category,
      article_id: 'id-' + category,
      generated_at: new Date(NOW - (category === staleTakeCategory ? 27 : 1) * 60 * 60 * 1000).toISOString(),
    }))
  const archivedStories = categories
    .filter(category => category !== missingArchiveCategory)
    .map(category => ({
      article_id: 'id-' + category,
      published_at: new Date(NOW - (category === staleCategory ? 73 : 12) * 60 * 60 * 1000).toISOString(),
    }))
  return { takes, archivedStories }
}

test('accepts a complete set of recent, archived category stories', () => {
  const { takes, archivedStories } = fixture()
  assert.equal(validatePulsePublication(takes, archivedStories, NOW).ok, true)
})

test('blocks an edition with a missing category', () => {
  const { takes, archivedStories } = fixture({ missingCategory: 'Money' })
  const result = validatePulsePublication(takes, archivedStories, NOW)
  assert.equal(result.ok, false)
  assert.deepEqual(result.missingCategories, ['Money'])
})

test('blocks a freshly generated take based on a stale source article', () => {
  const { takes, archivedStories } = fixture({ staleCategory: 'Policy' })
  const result = validatePulsePublication(takes, archivedStories, NOW)
  assert.equal(result.ok, false)
  assert.deepEqual(result.staleCategories, ['Policy'])
})

test('blocks a take whose source article cannot be verified in the archive', () => {
  const { takes, archivedStories } = fixture({ missingArchiveCategory: 'Tools' })
  const result = validatePulsePublication(takes, archivedStories, NOW)
  assert.equal(result.ok, false)
  assert.deepEqual(result.unverifiableCategories, ['Tools'])
})

test('blocks an old category generation even if the source article is recent', () => {
  const { takes, archivedStories } = fixture({ staleTakeCategory: 'Models' })
  const result = validatePulsePublication(takes, archivedStories, NOW)
  assert.equal(result.ok, false)
  assert.deepEqual(result.staleCategories, ['Models'])
})
