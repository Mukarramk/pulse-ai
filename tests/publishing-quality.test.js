const test = require('node:test')
const assert = require('node:assert/strict')

const {
  normalizeItem,
  extractImageUrls,
  extractArticleText,
  isAllowedSourceHost,
  isAllowedFeedContentType
} = require('../lib/rss')
const { cleanSourceContent, verifyArticle, fetchGeminiWithRetry } = require('../lib/gemini')
const { storyTitleSimilarity, newsletterPublisherKey, batchDeliveryIdempotencyKey, isAmbiguousProviderError, sendChunk } = require('../lib/newsletter')
const { isPublicAddress, hostAllowed, safeFetchTextWithRequest } = require('../lib/safe-fetch')
const { verifyResendWebhook, resendEventStatus, validateResendEvent } = require('../lib/resend-webhook')
const { isFresh, MAX_SOURCE_AGE_MS, FUTURE_DATE_TOLERANCE_MS } = require('../lib/publishing-quality')
const crypto = require('crypto')

test('missing RSS publication dates remain unknown', () => {
  const item = normalizeItem({
    title: 'New AI model adds tool-use capabilities',
    link: 'https://publisher.example/news/model',
    content: '<p>' + 'A substantive source paragraph. '.repeat(30) + '</p>'
  }, 'Publisher', 'publisher.example')
  assert.ok(item)
  assert.equal(item.pubDate, null)
})

test('source freshness accepts a story within the 48-hour window', () => {
  const now = Date.parse('2026-12-26T12:00:00.000Z')
  assert.equal(isFresh(new Date(now - MAX_SOURCE_AGE_MS).toISOString(), now), true)
  assert.equal(isFresh(new Date(now - MAX_SOURCE_AGE_MS + 1).toISOString(), now), true)
})

test('source freshness rejects stories older than 48 hours', () => {
  const now = Date.parse('2026-12-26T12:00:00.000Z')
  assert.equal(isFresh(new Date(now - MAX_SOURCE_AGE_MS - 1).toISOString(), now), false)
})

test('source freshness rejects missing and invalid publication dates', () => {
  const now = Date.parse('2026-12-26T12:00:00.000Z')
  assert.equal(isFresh(null, now), false)
  assert.equal(isFresh('', now), false)
  assert.equal(isFresh('not-a-date', now), false)
})

test('source freshness allows only a five-minute future-date tolerance', () => {
  const now = Date.parse('2026-12-26T12:00:00.000Z')
  assert.equal(isFresh(new Date(now + FUTURE_DATE_TOLERANCE_MS).toISOString(), now), true)
  assert.equal(isFresh(new Date(now + FUTURE_DATE_TOLERANCE_MS + 1).toISOString(), now), false)
})

test('publisher images are disabled unless reuse is explicitly allowed', () => {
  const raw = {
    title: 'AI research update',
    link: 'https://publisher.example/news/research',
    content: '<img src="https://publisher.example/media/story.jpg" width="900" height="600">'
  }
  const denied = normalizeItem(raw, 'Publisher', 'publisher.example')
  const allowed = normalizeItem(raw, 'Publisher', 'publisher.example', true)
  assert.deepEqual(denied.imageUrls, [])
  assert.deepEqual(allowed.imageUrls, ['https://publisher.example/media/story.jpg'])
})

test('image extraction rejects tiny tracking assets', () => {
  const urls = extractImageUrls({}, [
    '<img src="https://cdn.example/hero.jpg" width="900" height="600">',
    '<img src="https://cdn.example/pixel.gif" width="1" height="1">'
  ].join(''))
  assert.deepEqual(urls, ['https://cdn.example/hero.jpg'])
})

test('article extraction reads substantive paragraph text', () => {
  const html = '<html><nav>Navigation noise</nav><article><h1>Headline</h1>' +
    '<p>' + 'Substantive reporting about a new AI system. '.repeat(15) + '</p>' +
    '<p>' + 'Additional verified details and context. '.repeat(15) + '</p>' +
    '</article></html>'
  const text = extractArticleText(html)
  assert.ok(text.split(/\s+/).length >= 30)
  assert.ok(!text.includes('Navigation noise'))
})

test('article enrichment is restricted to the configured publisher host', () => {
  assert.equal(isAllowedSourceHost('https://publisher.example/story', 'publisher.example'), true)
  assert.equal(isAllowedSourceHost('https://cdn.publisher.example/story', 'publisher.example'), true)
  assert.equal(isAllowedSourceHost('https://evilpublisher.example/story', 'publisher.example'), false)
})

test('newsletter title similarity catches reordered near-duplicate headlines', () => {
  assert.ok(storyTitleSimilarity('OpenAI launches a new reasoning model for developers', 'Developers get a new reasoning model launched by OpenAI') >= 0.45)
  assert.ok(storyTitleSimilarity('OpenAI launches a new reasoning model', 'Court rules on social media privacy') < 0.2)
})

test('newsletter publisher diversity groups www and non-www URLs', () => {
  assert.equal(newsletterPublisherKey({ source_url: 'https://www.publisher.example/story', source: 'Publisher' }), 'publisher.example')
})

test('claim verification fails closed when a factual excerpt is absent', async () => {
  const previousFetch = global.fetch
  process.env.GEMINI_API_KEY = 'test-key'
  const source = 'The company announced a new model on December 24. The model supports tool use, according to the company.'
  const response = {
    verdict: 'pass',
    claims: [
      { claim: 'A model was announced.', status: 'attributed', source_excerpt: 'The company announced a new model on December 24.', attribution: 'the company' },
      { claim: 'It supports tool use.', status: 'attributed', source_excerpt: 'The model supports tool use, according to the company.', attribution: 'the company' }
    ],
    issues: []
  }
  try {
    global.fetch = async () => new Response(JSON.stringify({
      candidates: [{ content: { parts: [{ text: JSON.stringify(response) }] } }]
    }), { status: 200, headers: { 'content-type': 'application/json' } })
    const pass = await verifyArticle({ title: 'Model launch', content: source, story: 'A new model was announced.' })
    assert.equal(pass.passed, true)

    response.claims[1].source_excerpt = 'The model supports an unverified 10 million users.'
    const fail = await verifyArticle({ title: 'Model launch', content: source, story: 'A new model was announced.' })
    assert.equal(fail.passed, false)
  } finally {
    global.fetch = previousFetch
    delete process.env.GEMINI_API_KEY
  }
})

test('Gemini retries one transient capacity response and then succeeds', async () => {
  const statuses = [503, 200]
  const delays = []
  let calls = 0
  const response = await fetchGeminiWithRetry('https://gemini.example/generate', {}, {
    fetchImpl: async () => new Response('ok', { status: statuses[calls++] }),
    sleep: async ms => { delays.push(ms) }
  })
  assert.equal(response.status, 200)
  assert.equal(calls, 2)
  assert.deepEqual(delays, [500])
})

test('Gemini does not retry permanent errors or long provider cooldowns', async () => {
  for (const response of [
    new Response('bad request', { status: 400 }),
    new Response('busy', { status: 429, headers: { 'retry-after': '10' } })
  ]) {
    let calls = 0
    const result = await fetchGeminiWithRetry('https://gemini.example/generate', {}, {
      fetchImpl: async () => { calls += 1; return response },
      sleep: async () => { assert.fail('should not sleep') }
    })
    assert.equal(result.status, response.status)
    assert.equal(calls, 1)
  }
})

test('source cleanup removes markup and preserves usable words', () => {
  const clean = cleanSourceContent('<p>Verified AI research details.</p><script>tracking()</script>')
  assert.equal(clean.includes('<p>'), false)
  assert.equal(clean.includes('tracking'), false)
  assert.ok(clean.includes('Verified AI research details.'))
})

test('safe fetch rejects private, loopback, link-local and documentation IP ranges', () => {
  for (const ip of ['127.0.0.1','10.0.0.2','172.16.0.1','192.168.1.2','169.254.10.1','100.64.0.1','198.18.0.1','203.0.113.4','::1','fc00::1','fe80::1','2001:db8::1','2001:0db8:0000:0000:0000:0000:0000:0001','3fff::1']) {
    assert.equal(isPublicAddress(ip), false, ip)
  }
  assert.equal(isPublicAddress('8.8.8.8'), true)
  assert.equal(isPublicAddress('2606:4700:4700::1111'), true)
})

test('safe fetch host allowlist matches exact hosts and subdomains only', () => {
  assert.equal(hostAllowed('www.anthropic.com', ['anthropic.com']), true)
  assert.equal(hostAllowed('anthropic.com.evil.example', ['anthropic.com']), false)
  assert.equal(hostAllowed('evil-anthropic.com', ['anthropic.com']), false)
})

test('Anthropic article host can be explicitly allowed without broadening feed host trust', () => {
  const { isAllowedSourceHost } = require('../lib/rss')
  assert.equal(isAllowedSourceHost('https://www.anthropic.com/news', ['raw.githubusercontent.com','anthropic.com']), true)
  assert.equal(isAllowedSourceHost('https://evil.example/news', ['raw.githubusercontent.com','anthropic.com']), false)
})

test('newsletter edition uses the India calendar date and recipient idempotency is stable', () => {
  const { newsletterEditionDate, deliveryIdempotencyKey } = require('../lib/newsletter')
  assert.equal(newsletterEditionDate(new Date('2026-12-25T19:00:00.000Z')), '2026-12-26')
  assert.equal(deliveryIdempotencyKey('edition-1', 'Reader@example.com'), deliveryIdempotencyKey('edition-1', 'reader@example.com'))
  assert.notEqual(deliveryIdempotencyKey('edition-1', 'reader@example.com'), deliveryIdempotencyKey('edition-2', 'reader@example.com'))
})

test('Resend webhook signatures are verified, time-bounded and tamper evident', () => {
  const key = crypto.randomBytes(32)
  const secret = 'whsec_' + key.toString('base64')
  const body = Buffer.from(JSON.stringify({ type: 'email.delivered', data: { email_id: 'mail_123' } }))
  const timestamp = String(Math.floor(Date.now() / 1000))
  const id = 'evt_test_1'
  const signed = id + '.' + timestamp + '.' + body.toString('utf8')
  const signature = crypto.createHmac('sha256', key).update(signed).digest('base64')
  const headers = { 'svix-id': id, 'svix-timestamp': timestamp, 'svix-signature': 'v1,' + signature }
  assert.equal(verifyResendWebhook(body, headers, secret), true)
  assert.equal(verifyResendWebhook(Buffer.from(body.toString() + ' '), headers, secret), false)
  assert.equal(verifyResendWebhook(body, { ...headers, 'svix-timestamp': '1' }, secret), false)
  assert.equal(resendEventStatus('email.delivered'), 'delivered')
  assert.equal(resendEventStatus('email.opened'), null)
})

test('newsletter batch idempotency is stable for the same ordered recipient chunk', () => {
  const key = batchDeliveryIdempotencyKey('edition-1', ['a@example.com', 'b@example.com'])
  assert.equal(key, batchDeliveryIdempotencyKey('edition-1', ['a@example.com', 'b@example.com']))
  assert.notEqual(key, batchDeliveryIdempotencyKey('edition-1', ['b@example.com', 'a@example.com']))
})

test('newsletter batch uses strict atomic validation and only falls back after validation rejection', async () => {
  const optionsSeen = []
  const individualCalls = []
  const resend = {
    batch: { send: async (_payload, options) => {
      optionsSeen.push(options)
      return { data: null, error: { statusCode: 422, name: 'validation_error', message: 'one recipient is invalid' } }
    } },
    emails: { send: async (payload, options) => {
      individualCalls.push({ payload, options })
      return { data: { id: 'mail_' + individualCalls.length } }
    } }
  }
  const payload = [{ to: ['valid@example.com'] }, { to: ['invalid'] }]
  const result = await sendChunk(resend, payload, { dayKey: '2026-12-26', batchIndex: 0, deadline: Date.now() + 5000 })
  assert.equal(optionsSeen[0].batchValidation, 'strict')
  assert.equal(result.sent, 2)
  assert.equal(result.failed, 0)
  assert.equal(individualCalls.length, 2)
  assert.ok(individualCalls.every(call => Boolean(call.options.idempotencyKey)))
})

test('newsletter does not retry a rejected batch individually for account or ambiguous failures', async () => {
  for (const error of [
    { statusCode: 401, name: 'authentication_error', message: 'invalid API key' },
    { statusCode: 500, name: 'internal_server_error', message: 'provider unavailable' }
  ]) {
    let individualCalls = 0
    const resend = {
      batch: { send: async (_payload, options) => {
        assert.equal(options.batchValidation, 'strict')
        return { data: null, error }
      } },
      emails: { send: async () => { individualCalls += 1; return { data: { id: 'unexpected' } } } }
    }
    const result = await sendChunk(resend, [{ to: ['reader@example.com'] }], {
      dayKey: '2026-12-26', batchIndex: 0, deadline: Date.now() + 5000
    })
    assert.equal(individualCalls, 0)
    assert.equal(result.failed, 1)
  }
})

test('ambiguous Resend failures are never marked as safely retryable rejections', () => {
  assert.equal(isAmbiguousProviderError({ statusCode: 500 }), true)
  assert.equal(isAmbiguousProviderError({ name: 'idempotency_error', statusCode: 409 }), true)
  assert.equal(isAmbiguousProviderError({ statusCode: 429 }), false)
  assert.equal(isAmbiguousProviderError({ statusCode: 422, name: 'validation_error' }), false)
})

test('safe fetch follows only allowlisted HTTPS redirects', async () => {
 const calls=[]
 const response=await safeFetchTextWithRequest('https://publisher.example/feed.xml',{allowHosts:['publisher.example'],requireHttps:true,maxRedirects:2},async target=>{
  calls.push(target.href)
  return calls.length===1?{status:302,headers:{location:'https://cdn.publisher.example/feed.xml'},body:''}:{status:200,headers:{'content-type':'application/rss+xml'},body:'<rss></rss>'}
 })
 assert.equal(response.ok,true)
 assert.deepEqual(calls,['https://publisher.example/feed.xml','https://cdn.publisher.example/feed.xml'])
})
test('safe fetch rejects unapproved redirects and HTTPS downgrade',async()=>{
 for(const location of ['https://attacker.example/collect','http://publisher.example/feed.xml']){
  let calls=0
  await assert.rejects(safeFetchTextWithRequest('https://publisher.example/feed.xml',{allowHosts:['publisher.example'],requireHttps:true,maxRedirects:2},async()=>{calls++;return{status:302,headers:{location},body:''}}))
  assert.equal(calls,1)
 }
})
test('safe fetch rejects HTTP initial URLs when HTTPS is required',async()=>{
 let calls=0
 await assert.rejects(safeFetchTextWithRequest('http://publisher.example/feed.xml',{allowHosts:['publisher.example'],requireHttps:true},async()=>{calls++;return{status:200,headers:{},body:''}}),/HTTPS is required/)
 assert.equal(calls,0)
})
test('Resend webhook validation rejects malformed payloads, timestamps and delivery tokens',()=>{
 assert.equal(validateResendEvent(null).valid,false)
 assert.equal(validateResendEvent({type:'email.delivered',data:{},created_at:'not-a-date'}).valid,false)
 assert.equal(validateResendEvent({type:'email.delivered',data:{tags:{pulseai_delivery:'not-a-uuid'}},created_at:'2026-12-26T10:00:00.000Z'}).valid,false)
 const valid=validateResendEvent({type:'email.delivered',data:{email_id:'mail_123',tags:{pulseai_delivery:'123e4567-e89b-12d3-a456-426614174000'}},created_at:'2026-12-26T10:00:00.000Z'})
 assert.equal(valid.valid,true);assert.equal(valid.providerMessageId,'mail_123');assert.equal(valid.deliveryToken,'123e4567-e89b-12d3-a456-426614174000')
})

test('feed content types are strict by default with explicit source-specific exceptions', () => {
  assert.equal(isAllowedFeedContentType('application/rss+xml; charset=utf-8'), true)
  assert.equal(isAllowedFeedContentType('text/plain; charset=utf-8'), false)
  assert.equal(isAllowedFeedContentType('text/plain; charset=utf-8', ['text/plain']), true)
  assert.equal(isAllowedFeedContentType('text/html', ['text/plain']), false)
})
