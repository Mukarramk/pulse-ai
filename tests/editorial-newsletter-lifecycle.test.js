const test = require('node:test')
const assert = require('node:assert/strict')
const Module = require('node:module')
const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const matter = require('gray-matter')

process.env.UNSUBSCRIBE_SECRET = 'unit-test-only-secret'
process.env.NEWSLETTER_FROM = 'PulseAI <newsletter@pulseaibrief.com>'
process.env.RESEND_API_KEY = 'test-resend-key'

const slug = 'welcome-to-pulse-ai-brief-december-2026'
const articleUrl = 'https://www.pulseaibrief.com/editorial/' + slug
const editorialFile = path.join(process.cwd(), 'posts', 'editorials', slug + '.md')
const editorialMarkdown = matter(fs.readFileSync(editorialFile, 'utf8')).content
let harness

class FakeQuery {
  constructor(table) {
    this.table = table
    this.operation = 'select'
    this.payload = null
    this.filters = []
    this.returning = false
  }
  select() { this.returning = true; return this }
  not(field, operator, value) {
    this.filters.push(row => operator === 'is' && value === null ? row[field] !== null && row[field] !== undefined : true)
    return this
  }
  eq(field, value) { this.filters.push(row => row[field] === value); return this }
  gt(field, value) { this.filters.push(row => row[field] > value); return this }
  in(field, values) { this.filters.push(row => values.includes(row[field])); return this }
  order() { return this }
  limit(size) {
    return this.execute().then(result => ({ ...result, data: (result.data || []).slice(0, size) }))
  }
  maybeSingle() {
    if (harness.failConsentRead) return Promise.resolve({ data: null, error: { message: 'simulated consent read outage' } })
    if (harness.beforeConsentRead) harness.beforeConsentRead()
    const row = harness.subscribers.find(item => this.filters.every(filter => filter(item))) || null
    return Promise.resolve({ data: row, error: null })
  }
  update(payload) { this.operation = 'update'; this.payload = payload; return this }
  upsert(rows) {
    if (harness.failQueueUpsert) return Promise.resolve({ error: { message: 'simulated queue write outage' } })
    for (const row of rows) {
      const key = row.editorial_slug + ':' + row.email
      if (!harness.ledger.has(key)) harness.ledger.set(key, { ...row })
    }
    return Promise.resolve({ error: null })
  }
  execute() {
    if (this.table === 'subscribers' && this.operation === 'select') {
      if (harness.failSubscriberList) return Promise.resolve({ data: null, error: { message: 'simulated subscriber list outage' } })
      const rows = harness.subscribers.filter(row => this.filters.every(filter => filter(row)))
      return Promise.resolve({ data: rows.map(row => ({ ...row })), error: null })
    }
    if (this.table === 'pulse_editorial_email_sends' && this.operation === 'select') {
      if (harness.failLedgerRead) return Promise.resolve({ data: null, error: { message: 'simulated ledger read outage' } })
      const rows = [...harness.ledger.values()].filter(row => this.filters.every(filter => filter(row)))
      return Promise.resolve({ data: rows.map(row => ({ ...row })), error: null })
    }
    if (this.operation === 'update' && this.table === 'pulse_editorial_email_sends') {
      if (harness.failClaim && this.payload.status === 'sending' && this.returning) {
        return Promise.resolve({ data: null, error: { message: 'simulated conditional claim outage' } })
      }
      if (harness.failSentLedgerUpdate && this.payload.status === 'sent') {
        return Promise.resolve({ data: null, error: { message: 'simulated ledger outage' } })
      }
      if (harness.failMarkFailed && this.payload.status === 'failed') {
        return Promise.resolve({ data: null, error: { message: 'simulated failure-state write outage' } })
      }
      const changed = []
      for (const row of harness.ledger.values()) {
        if (!this.filters.every(filter => filter(row))) continue
        Object.assign(row, this.payload)
        changed.push({ ...row })
      }
      return Promise.resolve({ data: this.returning ? changed : null, error: null })
    }
    return Promise.resolve({ data: [], error: null })
  }
  then(resolve, reject) { return this.execute().then(resolve, reject) }
}

function makeHarness(emails = ['reader@example.org']) {
  return {
    subscribers: emails.map(email => ({ email, confirmed_at: '2026-12-01T00:00:00.000Z' })),
    ledger: new Map(),
    sends: [],
    sendBehavior: async () => ({ data: { id: 're_test_123' }, error: null }),
    beforeConsentRead: null,
    failSubscriberList: false,
    failQueueUpsert: false,
    failLedgerRead: false,
    failClaim: false,
    failConsentRead: false,
    failSentLedgerUpdate: false,
    failMarkFailed: false,
  }
}

const originalLoad = Module._load
Module._load = function(request, parent, isMain) {
  if (request === './supabase' && parent?.filename?.endsWith('/lib/editorial-newsletter.js')) {
    return { getServerSupabase: () => ({ from: table => new FakeQuery(table) }) }
  }
  if (request === './site' && parent?.filename?.endsWith('/lib/editorial-newsletter.js')) {
    return { SITE_URL: 'https://www.pulseaibrief.com' }
  }
  if (request === './email-utils' && parent?.filename?.endsWith('/lib/editorial-newsletter.js')) {
    return {
      escapeHtml: value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'),
      normalizeEmail: value => String(value || '').trim().toLowerCase(),
      unsubscribeUrl: email => 'https://www.pulseaibrief.com/api/unsubscribe?email=' + encodeURIComponent(email),
    }
  }
  if (request === './newsletter' && parent?.filename?.endsWith('/lib/editorial-newsletter.js')) {
    return { sendableEmail: value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim()) ? String(value).trim().toLowerCase() : null }
  }
  if (request === './publication-quality' && parent?.filename?.endsWith('/lib/editorial-newsletter.js')) {
    return { validateNewsletterSender: () => ({ ok: true }) }
  }
  if (request === 'resend') {
    return { Resend: class {
      constructor() {
        this.emails = {
          send: async (...args) => {
            harness.sends.push(args)
            return harness.sendBehavior(...args)
          },
        }
      }
    } }
  }
  return originalLoad.call(this, request, parent, isMain)
}

const senderPath = require.resolve('../lib/editorial-newsletter')
delete require.cache[senderPath]
const { sendMonthlyEditorial } = require('../lib/editorial-newsletter')
const originalFetch = global.fetch
global.fetch = async () => ({ ok: true, url: articleUrl })

test('sendMonthlyEditorial exercises the mocked Supabase and Resend delivery lifecycle', async t => {
  const originalHarness = harness
  try {
    await t.test('accepted provider response records the message and verifies idempotency plus full editorial payload', async () => {
      harness = makeHarness()
      const result = await sendMonthlyEditorial(slug)
      const row = harness.ledger.get(slug + ':reader@example.org')
      const [payload, options] = harness.sends[0]
      const expectedKey = 'editorial-' + crypto.createHash('sha256').update(slug + ':reader@example.org').digest('hex')
      assert.equal(result.sent, 1)
      assert.equal(row.status, 'sent')
      assert.equal(row.resend_id, 're_test_123')
      assert.equal(harness.sends.length, 1)
      assert.equal(payload.subject, 'Pulse AI Editorial')
      assert.equal(payload.to, 'reader@example.org')
      assert.equal(options.idempotencyKey, expectedKey)
      assert.ok(payload.text.includes('\n' + editorialMarkdown + '\n'))
      assert.ok(payload.html.includes('Hello, and thank you for being here at the beginning of our journey.'))
      assert.ok(payload.headers['List-Unsubscribe'])
      assert.equal(payload.headers['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click')
    })

    await t.test('unsubscribe discovered during the post-claim consent recheck is skipped', async () => {
      harness = makeHarness()
      harness.beforeConsentRead = () => { harness.subscribers = [] }
      const result = await sendMonthlyEditorial(slug)
      assert.equal(result.skipped, 1)
      assert.equal(harness.ledger.get(slug + ':reader@example.org').status, 'skipped')
      assert.equal(harness.sends.length, 0)
    })

    await t.test('definite Resend rejection is marked failed and is retryable', async () => {
      harness = makeHarness()
      harness.sendBehavior = async () => ({ data: null, error: { message: 'rejected by provider' } })
      const result = await sendMonthlyEditorial(slug)
      assert.equal(result.failed, 1)
      assert.equal(harness.ledger.get(slug + ':reader@example.org').status, 'failed')
      assert.equal(harness.sends.length, 1)
    })

    await t.test('ambiguous transport failure remains sending and blocks a later retry', async () => {
      harness = makeHarness()
      harness.sendBehavior = async () => { throw new Error('connection reset after request') }
      const result = await sendMonthlyEditorial(slug)
      assert.equal(result.failed, 1)
      assert.equal(harness.ledger.get(slug + ':reader@example.org').status, 'sending')
      await assert.rejects(() => sendMonthlyEditorial(slug), /unresolved in-flight send/)
      assert.equal(harness.sends.length, 1)
    })

    await t.test('provider acceptance followed by ledger update failure remains sending', async () => {
      harness = makeHarness()
      harness.failSentLedgerUpdate = true
      const result = await sendMonthlyEditorial(slug)
      assert.equal(result.failed, 1)
      assert.equal(harness.ledger.get(slug + ':reader@example.org').status, 'sending')
      await assert.rejects(() => sendMonthlyEditorial(slug), /unresolved in-flight send/)
      assert.equal(harness.sends.length, 1)
    })

    await t.test('two concurrent invocations cannot both claim and send the same recipient in the fake database', async () => {
      harness = makeHarness()
      let releaseProvider
      const providerGate = new Promise(resolve => { releaseProvider = resolve })
      harness.sendBehavior = async () => {
        await providerGate
        return { data: { id: 're_concurrent_123' }, error: null }
      }
      const first = sendMonthlyEditorial(slug)
      const second = sendMonthlyEditorial(slug)
      await new Promise(resolve => setImmediate(resolve))
      assert.equal(harness.sends.length, 1)
      releaseProvider()
      const results = await Promise.all([first, second])
      assert.equal(results.reduce((sum, result) => sum + (result.sent || 0), 0), 1)
      assert.equal(harness.ledger.get(slug + ':reader@example.org').status, 'sent')
      assert.equal(harness.sends.length, 1)
    })

    await t.test('subscriber eligibility query failure stops before queueing or sending', async () => {
      harness = makeHarness()
      harness.failSubscriberList = true
      await assert.rejects(() => sendMonthlyEditorial(slug), /Subscriber eligibility check failed/)
      assert.equal(harness.ledger.size, 0)
      assert.equal(harness.sends.length, 0)
    })

    await t.test('initial queue upsert failure stops before any provider call', async () => {
      harness = makeHarness()
      harness.failQueueUpsert = true
      await assert.rejects(() => sendMonthlyEditorial(slug), /Editorial send ledger unavailable/)
      assert.equal(harness.ledger.size, 0)
      assert.equal(harness.sends.length, 0)
    })

    await t.test('initial delivery-ledger read failure stops before any provider call', async () => {
      harness = makeHarness()
      harness.failLedgerRead = true
      await assert.rejects(() => sendMonthlyEditorial(slug), /Editorial send ledger read failed/)
      assert.equal(harness.ledger.get(slug + ':reader@example.org').status, 'queued')
      assert.equal(harness.sends.length, 0)
    })

    await t.test('conditional claim error stops before provider call and leaves row queued', async () => {
      harness = makeHarness()
      harness.failClaim = true
      await assert.rejects(() => sendMonthlyEditorial(slug), /Could not claim editorial recipient/)
      assert.equal(harness.ledger.get(slug + ':reader@example.org').status, 'queued')
      assert.equal(harness.sends.length, 0)
    })

    await t.test('post-claim consent query error fails closed without provider call', async () => {
      harness = makeHarness()
      harness.failConsentRead = true
      await assert.rejects(() => sendMonthlyEditorial(slug), /Could not recheck subscriber consent/)
      assert.equal(harness.ledger.get(slug + ':reader@example.org').status, 'sending')
      assert.equal(harness.sends.length, 0)
      await assert.rejects(() => sendMonthlyEditorial(slug), /unresolved in-flight send/)
    })

    await t.test('provider response without a message ID remains sending and blocks retry', async () => {
      harness = makeHarness()
      harness.sendBehavior = async () => ({ data: {}, error: null })
      const result = await sendMonthlyEditorial(slug)
      assert.equal(result.failed, 1)
      assert.equal(harness.ledger.get(slug + ':reader@example.org').status, 'sending')
      await assert.rejects(() => sendMonthlyEditorial(slug), /unresolved in-flight send/)
      assert.equal(harness.sends.length, 1)
    })

    await t.test('failure to record a definite provider rejection leaves sending and blocks retry', async () => {
      harness = makeHarness()
      harness.failMarkFailed = true
      harness.sendBehavior = async () => ({ data: null, error: { message: 'definite provider rejection' } })
      const result = await sendMonthlyEditorial(slug)
      assert.equal(result.failed, 1)
      assert.equal(harness.ledger.get(slug + ':reader@example.org').status, 'sending')
      await assert.rejects(() => sendMonthlyEditorial(slug), /unresolved in-flight send/)
      assert.equal(harness.sends.length, 1)
    })
  } finally {
    harness = originalHarness
  }
})

test.after(() => {
  global.fetch = originalFetch
  Module._load = originalLoad
  delete require.cache[senderPath]
})
