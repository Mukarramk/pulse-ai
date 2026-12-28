const test = require('node:test')
const assert = require('node:assert/strict')
const { selectFreshCandidates } = require('../lib/freshness')
const { storyParagraphs } = require('../lib/format')
const { fetchWithRetry } = require('../lib/gemini')

const NOW = Date.parse('2026-12-28T01:00:00.000Z')
const item = (id, pubDate) => ({ id, pubDate })
const ids = list => list.map(a => a.id)

test('rejects stale, undated and future feed items', () => {
  const list = [
    item('fresh', '2026-12-27T05:00:00Z'),
    item('chile', '2026-11-17T00:00:00Z'),
    item('undated', null),
    item('future', '2026-12-29T00:00:00Z'),
  ]
  assert.deepEqual(ids(selectFreshCandidates(list, null, NOW)), ['fresh'])
})

test('never replaces the live story with an older or identical one', () => {
  const list = [item('newer', '2026-12-27T10:00:00Z'), item('same', '2026-12-27T05:40:00Z'), item('older', '2026-12-26T00:00:00Z')]
  assert.deepEqual(ids(selectFreshCandidates(list, '2026-12-27T05:40:00Z', NOW)), ['newer'])
})

test('turns literal backslash-n text into paragraphs', () => {
  assert.deepEqual(storyParagraphs('One.\\n\\nTwo.'), ['One.', 'Two.'])
  assert.deepEqual(storyParagraphs('One.\n\nTwo.'), ['One.', 'Two.'])
  assert.deepEqual(storyParagraphs(null), [])
})

test('retries a temporary Gemini 503, but not a 400', async () => {
  const run = async statuses => {
    let calls = 0
    const fetchImpl = async () => { const status = statuses[calls++]; return { status, ok: status === 200 } }
    const res = await fetchWithRetry('https://example.invalid', {}, { delays: [0, 0], fetchImpl })
    return [res.status, calls]
  }
  assert.deepEqual(await run([503, 200]), [200, 2])
  assert.deepEqual(await run([503, 503, 503]), [503, 3])
  assert.deepEqual(await run([400]), [400, 1])
})
