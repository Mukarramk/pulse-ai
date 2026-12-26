const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { isAllowedHttpsUrl, isStrictDate, isIsoDateTime, canonicalUrl, parsePublishedDate } = require('./tracker-security')

const hosts = ['pib.gov.in', 'www.pib.gov.in']

test('allows HTTPS URLs on exact approved hosts', () => {
  assert.equal(isAllowedHttpsUrl('https://pib.gov.in/press', hosts), true)
  assert.equal(isAllowedHttpsUrl('https://www.pib.gov.in/press', hosts), true)
})

test('rejects HTTP, lookalike hosts, credentials and non-standard ports', () => {
  assert.equal(isAllowedHttpsUrl('http://pib.gov.in/press', hosts), false)
  assert.equal(isAllowedHttpsUrl('https://pib.gov.in.attacker.example/press', hosts), false)
  assert.equal(isAllowedHttpsUrl('https://user:pass@pib.gov.in/press', hosts), false)
  assert.equal(isAllowedHttpsUrl('https://pib.gov.in:8443/press', hosts), false)
})

test('rejects non-string and excessively long URLs', () => {
  assert.equal(isAllowedHttpsUrl(null, hosts), false)
  assert.equal(isAllowedHttpsUrl('https://pib.gov.in/' + 'x'.repeat(2100), hosts), false)
})

test('validates real calendar dates, not just date-shaped strings', () => {
  assert.equal(isStrictDate('2026-12-26'), true)
  assert.equal(isStrictDate('2026-02-29'), false)
  assert.equal(isStrictDate('2026-13-01'), false)
  assert.equal(isStrictDate('2026-2-01'), false)
})

test('canonicalizes URL fragments and trailing path slashes', () => {
  assert.equal(canonicalUrl('https://pib.gov.in/news///#section'), 'https://pib.gov.in/news')
})

test('distinguishes absent dates from invalid dates', () => {
  assert.equal(parsePublishedDate(''), null)
  assert.equal(parsePublishedDate('not-a-date'), undefined)
  assert.equal(parsePublishedDate('2026-02-30'), undefined)
  assert.equal(parsePublishedDate('2026-12-24T00:00:00Z').toISOString(), '2026-12-24T00:00:00.000Z')
})

test('accepts only canonical UTC ISO timestamps for candidate provenance', () => {
  assert.equal(isIsoDateTime('2026-12-24T00:00:00.000Z'), true)
  assert.equal(isIsoDateTime('2026-02-30T00:00:00.000Z'), false)
  assert.equal(isIsoDateTime('2026-12-24'), false)
  assert.equal(isIsoDateTime('2026-12-24T00:00:00+05:30'), false)
})


test('tracker intake workflow only runs its discovery job from main', () => {
  const workflow = fs.readFileSync(path.join(__dirname, '../.github/workflows/tracker-intake.yml'), 'utf8')
  assert.match(workflow, /^  discover:\n    if: github\\.ref == 'refs\\/heads\\/main'$/m)
})
