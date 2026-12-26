const fs = require('fs')
const path = require('path')
const crypto = require('crypto')
const Parser = require('rss-parser')

const parser = new Parser({ timeout: 15000 })
const INBOX = path.join(process.cwd(), 'data', 'trackers', 'inbox')
const SOURCES = require('../data/tracker-sources.json')
const DAYS_BACK = 30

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

function allowedUrl(value, hosts) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && hosts.includes(url.hostname)
  } catch {
    return false
  }
}

function matches(item, keywords) {
  const text = (String(item.title || '') + ' ' + cleanText(item.contentSnippet || item.content || item.summary || '')).toLowerCase()
  return keywords.some(keyword => text.includes(keyword.toLowerCase()))
}

function canonicalUrl(value) {
  const url = new URL(value)
  url.hash = ''
  while (url.pathname.length > 1 && url.pathname.endsWith('/')) url.pathname = url.pathname.slice(0, -1)
  return url.toString()
}

function stableId(url) {
  return crypto.createHash('sha256').update(url).digest('hex').slice(0, 20)
}

async function main() {
  fs.mkdirSync(INBOX, { recursive: true })
  const cutoff = Date.now() - DAYS_BACK * 24 * 60 * 60 * 1000
  let discovered = 0
  let failed = 0

  for (const source of SOURCES) {
    if (!allowedUrl(source.url, source.allowedHosts)) {
      console.error('Rejected non-HTTPS or unapproved source:', source.name)
      failed += 1
      continue
    }

    try {
      const feed = await parser.parseURL(source.url)
      for (const item of (feed.items || [])) {
        const rawSourceUrl = item.link || item.guid
        if (!rawSourceUrl || !allowedUrl(rawSourceUrl, source.allowedHosts)) continue
        const sourceUrl = canonicalUrl(rawSourceUrl)
        if (!matches(item, source.keywords || [])) continue

        const rawDate = item.isoDate || item.pubDate
        const parsedDate = rawDate ? new Date(rawDate) : null
        if (parsedDate && Number.isFinite(parsedDate.getTime()) && parsedDate.getTime() < cutoff) continue

        const id = stableId(sourceUrl)
        const file = path.join(INBOX, id + '.json')
        if (fs.existsSync(file)) continue

        const candidate = {
          id,
          title: cleanText(item.title) || 'Untitled source item',
          category: source.category,
          publisher: source.name,
          sourceUrl,
          sourcePublishedAt: parsedDate && Number.isFinite(parsedDate.getTime()) ? parsedDate.toISOString() : null,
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

        fs.writeFileSync(file, JSON.stringify(candidate, null, 2) + '\n', { flag: 'wx' })
        discovered += 1
      }
    } catch (error) {
      console.error('Feed failed:', source.name, error && error.message ? error.message : error)
      failed += 1
    }
  }

  console.log(JSON.stringify({ discovered, failed, inbox: INBOX }, null, 2))
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
