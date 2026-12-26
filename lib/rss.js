const Parser = require('rss-parser')
const feeds = require('../data/feeds')
const { categorize } = require('./categorize')
const { safeFetchText } = require('./safe-fetch')

const parser = new Parser({
  timeout: 10000,
  customFields: {
    item: [
      ['media:content', 'mediaContent'],
      ['media:thumbnail', 'mediaThumbnail']
    ]
  }
})

// Match keywords as words, not substrings ("ai" must not match "airline").
const matcherCache = new Map()
function hasKeyword(text, kw) {
  let re = matcherCache.get(kw)
  if (!re) {
    const esc = kw.replace(/[.*+?^$()|[\]{}]/g, '\\$&')
    re = new RegExp((kw.length <= 3 ? '\\b' + esc + 's?\\b' : '\\b' + esc), 'i')
    matcherCache.set(kw, re)
  }
  return re.test(text)
}

function isHttpUrl(value) {
  if (typeof value !== 'string' || !/^https?:\/\//i.test(value)) return false
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch (_) {
    return false
  }
}

function base64urlEncode(str) {
  return Buffer.from(str, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function base64urlDecode(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/')
  while (s.length % 4) s += '='
  return Buffer.from(s, 'base64').toString('utf8')
}

function firstString(value) {
  if (typeof value === 'string') return value
  if (Array.isArray(value)) {
    for (const entry of value) {
      const found = firstString(entry)
      if (found) return found
    }
  }
  if (value && typeof value === 'object') {
    return value.url || value.href || value.$?.url || value.$?.href || null
  }
  return null
}

function extractImageUrls(item, content) {
  const candidates = []
  const add = value => {
    if (typeof value !== 'string') return
    const url = value.trim().replace(/&amp;/g, '&')
    if (!isHttpUrl(url) || /(pixel|tracking|spacer|logo|avatar|icon|1x1)/i.test(url)) return
    if (!candidates.includes(url)) candidates.push(url)
  }

  add(firstString(item.mediaContent))
  add(firstString(item.mediaThumbnail))
  add(item.enclosure && item.enclosure.url)
  add(item.image && (item.image.url || item.image.href))

  const html = typeof content === 'string' ? content : ''
  const imageTags = html.match(/<img\b[^>]*>/gi) || []
  for (const tag of imageTags) {
    const width = tag.match(/\bwidth=["']?(\d+)/i)
    const height = tag.match(/\bheight=["']?(\d+)/i)
    if ((width && Number(width[1]) < 200) || (height && Number(height[1]) < 120)) continue
    const src = tag.match(/\b(?:src|data-src|data-original)=["']([^"']+)["']/i)
    if (src) add(src[1])
    const srcset = tag.match(/\bsrcset=["']([^"']+)["']/i)
    if (srcset) add(srcset[1].split(',')[0].trim().split(/\s+/)[0])
    if (candidates.length >= 3) break
  }

  return candidates.slice(0, 3)
}

/**
 * Normalize a feed item. Missing or invalid publication dates remain unknown;
 * they are never replaced with the current time.
 */
function normalizeItem(it, feedTitle, feedHost, imageReuseAllowed = false, articleHosts = []) {
  const BLOCKLIST = ['pikmin', 'nintendo', 'mario', 'zelda', 'pokemon', 'playstation', 'xbox', 'fortnite', 'minecraft', 'horror', 'spooky', 'celebrity', 'kardashian']

  const title = typeof it.title === 'string' ? it.title.trim() : ''
  if (!title) return null
  const titleLower = title.toLowerCase()
  if (BLOCKLIST.some(word => hasKeyword(titleLower, word))) return null

  const content = it['content:encoded'] || it.content || it.contentSnippet || ''
  const relevanceText = (title + ' ' + String(content).replace(/<[^>]*>/g, ' ').slice(0, 1600)).toLowerCase()
  const STRONG_SIGNALS = ['ai', 'artificial intelligence', 'machine learning', 'deep learning', 'neural network', 'llm', 'gpt', 'claude', 'gemini', 'llama', 'anthropic', 'openai', 'nvidia', 'gpu', 'agent', 'robot', 'automation', 'model', 'chip', 'algorithm']
  const titleIsRelevant = STRONG_SIGNALS.some(keyword => hasKeyword(titleLower, keyword))
  const contentSignalCount = STRONG_SIGNALS.filter(keyword => hasKeyword(relevanceText, keyword)).length
  if (!titleIsRelevant && contentSignalCount < 2) return null

  const candidateLink = it.link || it.guid || null
  const link = isHttpUrl(candidateLink) ? candidateLink : null
  if (!link) return null

  const rawDate = it.isoDate || it.pubDate || it.published || null
  const parsedDate = rawDate ? new Date(rawDate) : null
  const pubDate = parsedDate && Number.isFinite(parsedDate.getTime())
    ? parsedDate.toISOString()
    : null

  const imageUrls = imageReuseAllowed === true ? extractImageUrls(it, content) : []
  return {
    id: base64urlEncode(link),
    title,
    link,
    content,
    pubDate,
    source: feedTitle || null,
    feedHost: feedHost || null,
    articleHosts: Array.isArray(articleHosts) ? articleHosts : [],
    imageReuseAllowed: imageReuseAllowed === true,
    category: categorize(title, content),
    imageUrl: imageUrls[0] || null,
    imageUrls,
    authors: it.creator ? [it.creator] : []
  }
}

/**
 * Fetch and aggregate all configured feeds. Feed failures are isolated so one
 * publisher outage cannot block the remaining sources.
 */
function decodeHtmlEntities(value) {
  return String(value || '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#(\d+);/g, (_, code) => {
      const number = Number(code)
      return Number.isFinite(number) && number > 0 && number <= 0x10ffff ? String.fromCodePoint(number) : ' '
    })
}

function stripHtmlText(value) {
  return decodeHtmlEntities(String(value || '')
    .replace(/<(script|style|noscript|svg|nav|footer|aside|header|form)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim()
}

function extractArticleRegion(html) {
  const cleanedHtml = String(html || '')
    .replace(/<(script|style|noscript|svg|nav|footer|aside|header|form)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
  const articleMatch = cleanedHtml.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)
  const mainMatch = cleanedHtml.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)
  return articleMatch ? articleMatch[1] : (mainMatch ? mainMatch[1] : '')
}

function extractArticleText(html) {
  const region = extractArticleRegion(html)
  if (!region) return ''
  const paragraphs = Array.from(region.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi))
    .map(match => stripHtmlText(match[1]))
    .filter(text => text.length >= 35)
  return paragraphs.join('\n\n').slice(0, 20000)
}
function isAllowedSourceHost(urlValue, feedHosts) {
  try {
    const hostname = new URL(urlValue).hostname.toLowerCase()
    const allowed = Array.isArray(feedHosts) ? feedHosts : [feedHosts]
    return allowed.some(value => {
      const base = String(value || '').toLowerCase()
      return !!base && (hostname === base || hostname.endsWith('.' + base))
    })
  } catch (_) { return false }
}

async function fetchSourceMaterial(item) {
  const rssContent = typeof item.content === 'string' ? item.content : ''
  const rssWords = stripHtmlText(rssContent).split(/\s+/).filter(Boolean).length
  const rssImages = item.imageReuseAllowed === true ? (Array.isArray(item.imageUrls) ? item.imageUrls : (item.imageUrl ? [item.imageUrl] : [])) : []
  const fetchedAt = new Date().toISOString()
  const needsArticlePage = rssWords < 180 || rssImages.length < 2

  if (!needsArticlePage) {
    return { content: rssContent, method: 'rss', fetchedAt, wordCount: rssWords, imageUrls: rssImages.slice(0, 3) }
  }

  try {
    const allowedHosts = [item.feedHost].concat(Array.isArray(item.articleHosts) ? item.articleHosts : []).filter(Boolean)
    if (!isAllowedSourceHost(item.link, allowedHosts)) throw new Error('Source URL host does not match the configured publisher hosts')
    let targetUrl = item.link
    let response = null
    for (let hop = 0; hop <= 3; hop++) {
      if (!isAllowedSourceHost(targetUrl, allowedHosts)) throw new Error('Source redirect left the configured publisher hosts')
      response = await safeFetchText(targetUrl, {
        timeoutMs: 4000, maxBytes: 4 * 1024 * 1024, maxRedirects: 0, allowHosts: allowedHosts,
        headers: { 'User-Agent': 'PulseAI/1.0 (+https://www.pulseaibrief.com/)', 'Accept': 'text/html, application/xhtml+xml;q=0.9' }
      })
      if (![301, 302, 303, 307, 308].includes(response.status)) break
      const location = response.headers.get('location')
      if (!location || hop === 3) throw new Error('Source redirect limit exceeded')
      targetUrl = new URL(location, targetUrl).toString()
    }
    if (!response || !response.ok) throw new Error('HTTP ' + (response ? response.status : 'no response'))
    const contentType = response.headers.get('content-type') || ''
    if (!/text\/html|application\/xhtml\+xml/i.test(contentType)) throw new Error('Source page did not return HTML')
    const html = await response.text()

    const articleRegion = extractArticleRegion(html)
    const articleText = extractArticleText(html)
    const pageImages = item.imageReuseAllowed === true && articleRegion ? extractImageUrls({}, articleRegion) : []
    const imageUrls = rssImages.concat(pageImages).filter((url, index, all) => url && all.indexOf(url) === index).slice(0, 3)
    const articleWords = articleText.split(/\s+/).filter(Boolean).length

    if (articleWords >= 180) {
      return { content: articleText, method: 'article-page', fetchedAt: new Date().toISOString(), wordCount: articleWords, imageUrls }
    }
    if (rssWords >= 180) {
      return { content: rssContent, method: pageImages.length ? 'rss+article-images' : 'rss', fetchedAt: new Date().toISOString(), wordCount: rssWords, imageUrls }
    }
    return { content: rssContent, method: 'rss-insufficient', fetchedAt, wordCount: rssWords, imageUrls, error: 'Article page did not expose enough substantive text' }
  } catch (error) {
    return { content: rssContent, method: rssWords >= 180 ? 'rss' : 'rss-insufficient', fetchedAt, wordCount: rssWords, imageUrls: rssImages.slice(0, 3), error: error.message || 'Source page fetch failed' }
  }
}
const FEED_TIMEOUT_MS = 8000
const MAX_FEED_BYTES = 5 * 1024 * 1024
const MAX_ITEMS_PER_FEED = 50


function isAllowedFeedContentType(value, sourceSpecificTypes = []) {
  const contentType = String(value || '').split(';')[0].trim().toLowerCase()
  const allowed = ['application/rss+xml', 'application/atom+xml', 'application/xml', 'text/xml', 'application/rdf+xml']
    .concat(Array.isArray(sourceSpecificTypes) ? sourceSpecificTypes : [])
  return allowed.includes(contentType)
}

async function fetchAndParseFeed(feedCfg) {
  const feedUrl = new URL(feedCfg.url)
  const allowedHosts = Array.isArray(feedCfg.allowedFeedHosts) && feedCfg.allowedFeedHosts.length ? feedCfg.allowedFeedHosts : [feedUrl.hostname]
  if (feedUrl.protocol !== 'https:' || !isAllowedSourceHost(feedCfg.url, allowedHosts)) throw new Error('Feed URL must use HTTPS and match its configured host allowlist')
  const response = await safeFetchText(feedCfg.url, {
    timeoutMs: FEED_TIMEOUT_MS, maxBytes: MAX_FEED_BYTES, maxRedirects: 3,
    allowHosts: allowedHosts, requireHttps: true,
    headers: { 'User-Agent': 'PulseAI/1.0 (+https://www.pulseaibrief.com/)', 'Accept': 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9' }
  })
  if (!response.ok) throw new Error('HTTP ' + response.status)
  if (!isAllowedFeedContentType(response.headers.get('content-type'), feedCfg.allowedFeedContentTypes)) throw new Error('Feed response did not return an approved XML content type')
  return parser.parseString(await response.text())
}

async function fetchAllFeeds() {
  const items = []
  const feedHealth = []
  const results = await Promise.allSettled(
    feeds.map(async feedCfg => ({ feedCfg, feed: await fetchAndParseFeed(feedCfg) }))
  )

  results.forEach((result, i) => {
    if (result.status !== 'fulfilled') {
      const reason = result.reason
      const message = reason && reason.message ? reason.message : String(reason)
      console.warn('Failed to fetch feed ' + feeds[i].url + ': ' + message)
      feedHealth.push({ source: feeds[i].title, status: 'error', error: message })
      return
    }
    const { feedCfg, feed } = result.value
    const srcTitle = feed.title || feedCfg.title || new URL(feedCfg.url).hostname
    if (!Array.isArray(feed.items)) {
      feedHealth.push({ source: srcTitle, status: 'error', error: 'Feed returned no item collection' })
      return
    }
    let acceptedItems = 0
    const itemsToProcess = feed.items.slice(0, MAX_ITEMS_PER_FEED)
    for (const item of itemsToProcess) {
      const normalized = normalizeItem(item, srcTitle, new URL(feedCfg.url).hostname.toLowerCase(), feedCfg.imageReuseAllowed === true, feedCfg.articleHosts || [])
      if (normalized) {
        normalized.sourceKind = feedCfg.kind || 'reporting'
        items.push(normalized)
        acceptedItems += 1
      }
    }
    feedHealth.push({ source: srcTitle, status: 'ok', feed_items_total: feed.items.length, items_considered: itemsToProcess.length, accepted_items: acceptedItems })
  })

  const map = new Map()
  items.sort((a, b) => {
    if (!a.pubDate) return 1
    if (!b.pubDate) return -1
    return new Date(b.pubDate) - new Date(a.pubDate)
  })
  for (const item of items) {
    if (!map.has(item.link)) map.set(item.link, item)
  }

  const sortedItems = Array.from(map.values()).sort((a, b) => {
    if (!a.pubDate) return 1
    if (!b.pubDate) return -1
    return new Date(b.pubDate) - new Date(a.pubDate)
  })
  return { items: sortedItems, feedHealth }
}

module.exports = { fetchAllFeeds, fetchSourceMaterial, extractArticleText, isAllowedSourceHost, isAllowedFeedContentType, normalizeItem, base64urlDecode, base64urlEncode, hasKeyword, extractImageUrls }
