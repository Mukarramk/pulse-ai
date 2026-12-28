const test = require('node:test')
const assert = require('node:assert/strict')
process.env.UNSUBSCRIBE_SECRET = 'unit-test-only-secret'
const {
  fetchAllPages,
  loadPublishedEditorial,
  buildEditorialEmail,
} = require('../lib/editorial-newsletter')
const {
  parseEditorialStatus,
  shouldSendNewlyPublishedEditorial,
} = require('../scripts/editorial-publication-transition')

test('loads the published December editorial without rewriting its source text', () => {
  const editorial = loadPublishedEditorial('welcome-to-pulse-ai-brief-december-2026')
  assert.equal(editorial.frontmatter.status, 'published')
  assert.equal(editorial.frontmatter.author, 'Vanita Ghumnani')
  assert.match(editorial.markdown, /Hello, and thank you for being here at the beginning of our journey\./)
  assert.match(editorial.markdown, /\*\*Vanita Ghumnani\*\*/)
})

test('uses the approved subject and includes the complete editorial body and unsubscribe link', async () => {
  const editorial = loadPublishedEditorial('welcome-to-pulse-ai-brief-december-2026')
  const email = await buildEditorialEmail({ editorial, email: 'reader@example.org' })
  assert.equal(email.subject, 'Pulse AI Editorial')
  assert.match(email.text, /Hello, and thank you for being here at the beginning of our journey\./)
  assert.match(email.text, /Our Promises to You/)
  assert.match(email.text, /Unsubscribe: https:\/\/www\.pulseaibrief\.com\/api\/unsubscribe/)
  assert.match(email.html, /Read this editorial on PulseAI/)
})

test('escapes editorial content before embedding it in HTML', async () => {
  const email = await buildEditorialEmail({
    editorial: {
      slug: 'safe-test',
      frontmatter: { title: '<script>alert(1)</script>', subtitle: 'Test', author: 'PulseAI Team' },
      markdown: '<img src=x onerror=alert(1)>',
    },
    email: 'reader@example.org',
  })
  assert.doesNotMatch(email.html, /<script>/)
  assert.doesNotMatch(email.html, /<img src=x/)
  assert.match(email.html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/)
})

test('paginates beyond Supabase response caps without dropping rows', async () => {
  const source = Array.from({ length: 1205 }, (_, index) => ({ email: 'reader' + index + '@example.org' }))
  const result = await fetchAllPages(
    () => ({
      range: async (from, to) => ({ data: source.slice(from, to + 1), error: null }),
    }),
    'test query failed'
  )
  assert.equal(result.length, 1205)
  assert.equal(result[0].email, 'reader0@example.org')
  assert.equal(result[1204].email, 'reader1204@example.org')
})

test('stops pagination on an empty page when total rows are an exact page multiple', async () => {
  const source = Array.from({ length: 1000 }, (_, index) => ({ id: index }))
  let calls = 0
  const result = await fetchAllPages(
    () => ({
      range: async (from, to) => {
        calls += 1
        return { data: source.slice(from, to + 1), error: null }
      },
    }),
    'test query failed'
  )
  assert.equal(result.length, 1000)
  assert.equal(calls, 3)
})

test('recognizes a draft-to-published transition', () => {
  assert.equal(parseEditorialStatus('title: Test\nstatus: draft\n'), 'draft')
  assert.equal(shouldSendNewlyPublishedEditorial('title: Test\nstatus: draft\n', 'title: Test\nstatus: published\n'), true)
})

test('allows a newly added editorial only when its current status is published', () => {
  assert.equal(shouldSendNewlyPublishedEditorial(null, 'title: Test\nstatus: published\n'), true)
  assert.equal(shouldSendNewlyPublishedEditorial(null, 'title: Test\nstatus: draft\n'), false)
})

test('does not resend when an already-published editorial is edited', () => {
  assert.equal(shouldSendNewlyPublishedEditorial('title: Old\nstatus: published\n', 'title: Updated\nstatus: published\n'), false)
})

test('fails closed when an existing editorial has an invalid previous status', () => {
  assert.throws(
    () => shouldSendNewlyPublishedEditorial('title: Old\n', 'title: Updated\nstatus: published\n'),
    /Previous editorial publication status is missing or invalid/
  )
})
