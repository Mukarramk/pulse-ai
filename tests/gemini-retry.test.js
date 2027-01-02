const test = require('node:test')
const assert = require('node:assert')
const { rewriteArticle } = require('../lib/gemini')

const article = { title: 'AI model news', content: 'A company described a new AI model. '.repeat(5), category: 'Models', source: 'Example' }
const words = Array(60).fill('word').join(' ')
const good = JSON.stringify({ engineer: 'a', pm: 'b', founder: 'c', email: 'd', story: words + '\n\n' + words })
const garbled = '{ "engineer: "broken'

function replies(...texts) {
  let calls = 0
  const fetchImpl = async () => {
    const text = texts[Math.min(calls++, texts.length - 1)]
    return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) }
  }
  return { fetchImpl, calls: () => calls }
}

test.beforeEach(() => { process.env.GEMINI_API_KEY = 'test-key' })

test('a garbled reply is retried once and the second answer is used', async () => {
  const r = replies(garbled, good)
  const result = await rewriteArticle(article, { fetchImpl: r.fetchImpl })
  assert.strictEqual(result.error, null)
  assert.strictEqual(r.calls(), 2)
})

test('two garbled replies give up with the parse error', async () => {
  const r = replies(garbled)
  const result = await rewriteArticle(article, { fetchImpl: r.fetchImpl })
  assert.match(result.error, /^JSON parse failed/)
  assert.strictEqual(r.calls(), 2)
})

test('a good reply is asked for only once', async () => {
  const r = replies(good)
  await rewriteArticle(article, { fetchImpl: r.fetchImpl })
  assert.strictEqual(r.calls(), 1)
})
