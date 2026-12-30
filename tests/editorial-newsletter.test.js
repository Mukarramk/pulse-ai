const test = require('node:test')
const assert = require('node:assert/strict')
process.env.UNSUBSCRIBE_SECRET = 'unit-test-only-secret'
const {
  fetchAllPages,
  loadPublishedEditorial,
  buildEditorialEmail,
  isCanonicalEditorialUrl,
} = require('../lib/editorial-newsletter')
const {
  canClaimDelivery,
  shouldSkipUnconfirmedSubscriber,
  classifyProviderOutcome,
} = require('../lib/editorial-delivery-state')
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

function mockKeysetQuery(source, cursor, calls) {
  return {
    order(field, options) {
      assert.equal(field, 'email')
      assert.deepEqual(options, { ascending: true })
      return this
    },
    async limit(size) {
      calls.push(cursor)
      return { data: source.filter(row => !cursor || row.email > cursor).slice(0, size), error: null }
    },
  }
}

test('paginates confirmed recipients by stable email key without skipping rows', async () => {
  const source = Array.from({ length: 1205 }, (_, index) => ({ email: 'reader' + String(index).padStart(4, '0') + '@example.org' }))
  const calls = []
  const result = await fetchAllPages(cursor => mockKeysetQuery(source, cursor, calls), 'test query failed')
  assert.equal(result.length, 1205)
  assert.equal(result[0].email, 'reader0000@example.org')
  assert.equal(result[1204].email, 'reader1204@example.org')
  assert.equal(calls.length, 3)
  assert.equal(calls[1], 'reader0499@example.org')
  assert.equal(calls[2], 'reader0999@example.org')
})

test('keyset pagination handles an exact page multiple without offset shifting', async () => {
  const source = Array.from({ length: 1000 }, (_, index) => ({ email: 'reader' + String(index).padStart(4, '0') + '@example.org' }))
  const calls = []
  const result = await fetchAllPages(cursor => mockKeysetQuery(source, cursor, calls), 'test query failed')
  assert.equal(result.length, 1000)
  assert.equal(calls.length, 3)
})

test('canonical editorial URL requires exact HTTPS origin and path', () => {
  const expected = 'https://www.pulseaibrief.com/editorial/monthly-edition'
  assert.equal(isCanonicalEditorialUrl(expected, expected), true)
  assert.equal(isCanonicalEditorialUrl('https://www.pulseaibrief.com.evil.test/editorial/monthly-edition', expected), false)
  assert.equal(isCanonicalEditorialUrl('https://preview.pulseaibrief.com/editorial/monthly-edition', expected), false)
  assert.equal(isCanonicalEditorialUrl('https://www.pulseaibrief.com/editorial/monthly-edition/extra', expected), false)
  assert.equal(isCanonicalEditorialUrl('https://www.pulseaibrief.com/editorial/monthly-edition?redirect=evil', expected), false)
  assert.equal(isCanonicalEditorialUrl('http://www.pulseaibrief.com/editorial/monthly-edition', expected), false)
})

test('successful provider acceptance with message ID becomes sent', () => {
  assert.equal(classifyProviderOutcome({ providerCallStarted: true, providerAccepted: true, providerRejected: false, messageId: 're_123' }), 'sent')
})

test('unsubscribed recipient is excluded before provider delivery', () => {
  assert.equal(shouldSkipUnconfirmedSubscriber(null), true)
  assert.equal(shouldSkipUnconfirmedSubscriber({ email: 'confirmed@example.org' }), false)
})

test('definite provider rejection is retryable as failed', () => {
  assert.equal(classifyProviderOutcome({ providerCallStarted: true, providerAccepted: false, providerRejected: true }), 'failed')
})

test('ambiguous provider outcome remains sending and is not retryable', () => {
  assert.equal(classifyProviderOutcome({ providerCallStarted: true, providerAccepted: false, providerRejected: false }), 'sending')
  assert.equal(canClaimDelivery('sending'), false)
})

test('conditional delivery claim permits only one concurrent claimant', () => {
  let status = 'queued'
  const claim = () => {
    if (!canClaimDelivery(status)) return false
    status = 'sending'
    return true
  }
  assert.equal(claim(), true)
  assert.equal(claim(), false)
  assert.equal(status, 'sending')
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
