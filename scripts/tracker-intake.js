const fs = require('fs')
const path = require('path')
const crypto = require('crypto')
const Parser = require('rss-parser')
const { isAllowedHttpsUrl, canonicalUrl, parsePublishedDate } = require('./tracker-security')
const { assertCompleteDiscovery } = require('./tracker-intake-status')

const parser = new Parser()
const INBOX = path.join(process.cwd(), 'data', 'trackers', 'inbox')
const SOURCES = require('../data/tracker-sources.json')
const DAYS_BACK = 30
const MAX_FEED_BYTES = 1024 * 1024
const MAX_REDIRECTS = 3
const TIMEOUT_MS = 15000

function cleanText(value) {
  return String(value || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 700)
}

function matches(item, keywords) {
  const text = (String(item.title || '') + ' ' + cleanText(item.contentSnippet || item.content || item.summary || '')).toLowerCase()
  return keywords.some(keyword => text.includes(keyword.toLowerCase()))
}

function stableId(url) {
  return crypto.createHash('sha256').update(url).digest('hex').slice(0, 20)
}

async function fetchFeed(source) {
  let currentUrl = source.url

  for (let redirects = 0; redirects <= MAX_REDIRECTS; redirects += 1) {
    if (!isAllowedHttpsUrl(currentUrl, source.allowedHosts)) {
      throw new Error('Feed URL or redirect target is outside the approved HTTPS host allow-list')
    }

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS)
    try {
      const response = await fetch(currentUrl, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: { accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml' }
      })

      if ([301, 302, 303, 307, 308].includes(response.status)) {
        const location = response.headers.get('location')
        if (!location || redirects === MAX_REDIRECTS) throw new Error('Feed redirect limit exceeded or Location missing')
        currentUrl = new URL(location, currentUrl).toString()
        continue
      }
      if (!response.ok) throw new Error('Feed returned HTTP ' + response.status)

      const declaredLength = Number(response.headers.get('content-length') || 0)
      if (declaredLength > MAX_FEED_BYTES) throw new Error('Feed exceeds maximum allowed size')

      if (!response.body) throw new Error('Feed response has no body')
      const reader = response.body.getReader()
      const chunks = []
      let totalBytes = 0
      while (true) {
        const part = await reader.read()
        if (part.done) break
        totalBytes += part.value.byteLength
        if (totalBytes > MAX_FEED_BYTES) {
          await reader.cancel()
          throw new Error('Feed exceeds maximum allowed size')
        }
        chunks.push(Buffer.from(part.value))
      }
      const body = Buffer.concat(chunks).toString('utf8')
      return parser.parseString(body)
    } finally {
      clearTimeout(timeout)
    }
  }

  throw new Error('Feed redirect limit exceeded')
}

async function main() {
  fs.mkdirSync(INBOX, { recursive: true })
  const cutoff = Date.now() - DAYS_BACK * 24 * 60 * 60 * 1000
  let discovered = 0
  let failed = 0
  let rejectedDates = 0

  for (const source of SOURCES) {
    if (!source || typeof source.name !== 'string' ||
        !Array.isArray(source.allowedHosts) ||
        !isAllowedHttpsUrl(source.url, source.allowedHosts)) {
      console.error('Rejected source configuration:', source && source.name ? source.name : 'unknown')
      failed += 1
      continue
    }

    try {
      const feed = await fetchFeed(source)
      for (const item of (feed.items || [])) {
        const rawSourceUrl = item.link || item.guid
        if (!rawSourceUrl) continue
        let resolvedUrl
        try { resolvedUrl = new URL(rawSourceUrl, source.url).toString() } catch { continue }
        if (!isAllowedHttpsUrl(resolvedUrl, source.allowedHosts)) continue

        const sourceUrl = canonicalUrl(resolvedUrl)
        if (!matches(item, source.keywords || [])) continue

        const rawDate = item.isoDate || item.pubDate
        const parsedDate = parsePublishedDate(rawDate)
        if (parsedDate === undefined) {
          rejectedDates += 1
          continue
        }
        if (parsedDate && parsedDate.getTime() < cutoff) continue

        const id = stableId(sourceUrl)
        const file = path.join(INBOX, id + '.json')
        if (fs.existsSync(file)) continue

        const candidate = {
          id,
          title: cleanText(item.title) || 'Untitled source item',
          category: source.category,
          publisher: source.name,
          sourceUrl,
          sourcePublishedAt: parsedDate ? parsedDate.toISOString() : null,
          sourceExcerpt: cleanText(item.contentSnippet || item.content || item.summary || ''),
          sourceType: 'official-source-feed',
          reviewStatus: 'needs_editorial_review',
          publicationStatus: 'not_published',
          discoveredAt: new Date().toISOString(),
          editorialChecks: {
            primaryDocumentOpened: false,
            claimsVerifiedAgainstPrimarySource: false,
            legalStatusChecked: false,
            duplicateChecked: true,
            editorApproved: false
          },
          automationNote: 'Discovery candidate only. This record is not a verified tracker entry and must not be displayed publicly until an editor completes the checks and approves it.'
        }

        fs.writeFileSync(file, JSON.stringify(candidate, null, 2) + '\n', { flag: 'wx', mode: 0o600 })
        discovered += 1
      }
    } catch (error) {
      console.error('Feed failed:', source.name, error && error.message ? error.message : error)
      failed += 1
    }
  }

  console.log(JSON.stringify({ discovered, failed, rejectedDates, inbox: INBOX }, null, 2))
  assertCompleteDiscovery({ configuredSources: SOURCES.length, failedSources: failed })
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
