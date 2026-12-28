const test = require('node:test')
const assert = require('node:assert/strict')
process.env.UNSUBSCRIBE_SECRET = 'unit-test-only-secret'
const {
  loadPublishedEditorial,
  buildEditorialEmail,
} = require('../lib/editorial-newsletter')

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
  assert.match(email.html, /&lt;script&gt;alert\\(1\\)&lt;\\/script&gt;/)
})
