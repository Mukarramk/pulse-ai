const Parser = require('rss-parser')
const feeds = require('../data/feeds')
const { categorize } = require('./categorize')
const { cleanImageUrl } = require('./images')

const parser = new Parser({ timeout: 10000 })
const ARTICLE_IMAGE_HOSTS = new Set(['www.eu-startups.com', 'eu-startups.com'])

function decodeHtml(value) {
  return String(value || '')
    .replace(/&amp;/gi, '&')
    .replace(/&#0*38;/gi, '&')
    .replace(/&#x0*26;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;|&#x0*27;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
}

function imageUrlFromValue(value, baseUrl) {
  if (typeof value !== 'string' || !value.trim()) return null
  try {
    const url = new URL(decodeHtml(value.trim()), baseUrl)
    const isPublisherHttp = url.protocol === 'http:' && ARTICLE_IMAGE_HOSTS.has(url.hostname)
    if ((url.protocol !== 'https:' && !isPublisherHttp) || url.username || url.password) return null
    return cleanImageUrl(url.toString())
  } catch {
    return null
  }
}

async function readResponseTextLimited(response, maxBytes) {
  if (response.body && typeof response.body.getReader === 'function') {
    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let text = ''
    let bytes = 0
    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        bytes += value.byteLength
        if (bytes > maxBytes) {
          await reader.cancel()
          return null
        }
        text += decoder.decode(value, { stream: true })
      }
      return text + decoder.decode()
    } finally {
      reader.releaseLock()
    }
  }
  const text = await response.text()
  return Buffer.byteLength(text, 'utf8') <= maxBytes ? text : null
}

// The article-body image is authoritative; social metadata is only a fallback.
function extractArticleBodyImage(html, pageUrl) {
  if (typeof html !== 'string') return null
  const contentClasses = [
    'entry-content', 'post-content', 'article-content', 'article-body',
    'post-body', 'td-post-content', 'single-content', 'story-content',
    'content__body',
  ]
  const openingTags = /<(article|div|section)\b[^>]*\bclass\s*=\s*(["'])(.*?)\2[^>]*>/gi
  let container = null
  let opening
  while ((opening = openingTags.exec(html))) {
    const classes = opening[3].split(/\s+/)
    if (!contentClasses.some(name => classes.includes(name))) continue
    const tagName = opening[1].toLowerCase()
    const tagPattern = new RegExp('</?' + tagName + '\\b[^>]*>', 'gi')
    tagPattern.lastIndex = opening.index
    let depth = 0
    let token
    let closeEnd = -1
    while ((token = tagPattern.exec(html))) {
      if (/^<\//.test(token[0])) depth -= 1
      else if (!/\/>$/.test(token[0])) depth += 1
      if (depth === 0) {
        closeEnd = tagPattern.lastIndex
        break
      }
    }
    if (closeEnd > openingTags.lastIndex) {
      container = html.slice(openingTags.lastIndex, closeEnd - ('</' + tagName + '>').length)
      break
    }
  }
  if (!container) return null

  const images = container.match(/<img\b[^>]*>/gi) || []
  for (const tag of images) {
    const attrs = {}
    const attrPattern = /([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g
    let match
    while ((match = attrPattern.exec(tag))) {
      attrs[match[1].toLowerCase()] = match[2] ?? match[3] ?? match[4] ?? ''
    }
    const classText = (attrs.class || '').toLowerCase()
    const role = (attrs.role || '').toLowerCase()
    if (role === 'presentation' || /logo|avatar|author|icon|emoji|advert|banner|tracking/.test(classText)) continue
    const candidates = []
    if (attrs['data-large-file']) candidates.push(attrs['data-large-file'])
    const srcset = attrs['data-srcset'] || attrs.srcset
    if (srcset) {
      const choices = srcset.split(',').map(part => {
        const bits = part.trim().split(/\s+/)
        const width = bits[1] && bits[1].endsWith('w') ? Number(bits[1].slice(0, -1)) : 0
        return { url: bits[0], width }
      }).filter(item => item.url)
      choices.sort((a, b) => b.width - a.width)
      if (choices[0]) candidates.push(choices[0].url)
    }
    candidates.push(attrs['data-original'], attrs['data-lazy-src'], attrs['data-src'], attrs.src)
    for (const value of candidates) {
      const image = imageUrlFromValue(value, pageUrl)
      if (image) return image
    }
  }
  return null
}

function extractMetaImage(html, pageUrl) {
  if (typeof html !== 'string') return null
  // Prefer the first image in the publisher's actual article-body content.
  // Open Graph and Twitter images are social-card fallbacks, not editorial order.
  const bodyImage = extractArticleBodyImage(html, pageUrl)
  if (bodyImage) return bodyImage
  const metas = html.match(/<meta\b[^>]*>/gi) || []
  const values = []
  for (const tag of metas) {
    const attrs = {}
    const attrPattern = /([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g
    let match
    while ((match = attrPattern.exec(tag))) {
      attrs[match[1].toLowerCase()] = match[2] ?? match[3] ?? match[4] ?? ''
    }
    const key = (attrs.property || attrs.name || attrs.itemprop || '').toLowerCase()
    if (['og:image', 'og:image:url', 'twitter:image', 'twitter:image:src', 'image'].includes(key)) {
      const image = imageUrlFromValue(attrs.content || attrs.src, pageUrl)
      if (image) values.push({ key, image })
    }
  }
  const preferred = ['og:image', 'og:image:url', 'twitter:image', 'twitter:image:src', 'image']
  for (const key of preferred) {
    const found = values.find(item => item.key === key)
    if (found) return found.image
  }
  return null
}

async function fetchArticleMainImage(articleUrl) {
  let page
  try {
    page = new URL(articleUrl)
  } catch {
    return null
  }
  if (page.protocol !== 'https:' || !ARTICLE_IMAGE_HOSTS.has(page.hostname)) return null

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 4500)
  try {
    const response = await fetch(page.toString(), {
      method: 'GET',
      redirect: 'manual',
      signal: controller.signal,
      headers: {
        Accept: 'text/html,application/xhtml+xml',
        'User-Agent': 'PulseAI-ArticleImageBot/1.0',
      },
    })
    if (!response.ok || response.status >= 300) return null
    const finalUrl = new URL(response.url || page.toString())
    if (finalUrl.hostname !== page.hostname || !['text/html', 'application/xhtml+xml'].some(type => (response.headers.get('content-type') || '').includes(type))) return null
    const contentLength = Number(response.headers.get('content-length') || 0)
    if (contentLength > 500_000) return null
    const html = await readResponseTextLimited(response, 500_000)
    if (html === null) return null
    return extractMetaImage(html, finalUrl.toString())
  } catch {
    return null
  } finally {
    clearTimeout(timeout)
  }
}

// Match keywords as words, not substrings ("ai" must not match "airline", "ban" must not match "bank").
// Short keywords (<= 3 chars) must be whole words (an optional plural s is allowed);
// longer ones only need a word boundary at the start so "agent" still matches "agents".
const matcherCache = new Map()
function hasKeyword(text, kw) {
  let re = matcherCache.get(kw)
  if (!re) {
    const esc = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    re = new RegExp(kw.length <= 3 ? `\\b${esc}s?\\b` : `\\b${esc}`, 'i')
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

function firstMediaUrl(value) {
  if (!value) return null
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = firstMediaUrl(item)
      if (found) return found
    }
    return null
  }
  if (typeof value === 'string') return value
  if (typeof value === 'object') {
    return value.url || value.href || value.src || value.$?.url || value.$?.href || value.$?.src || null
  }
  return null
}

/**
 * Normalize a feed item into a consistent article object.
 * Returns null if the article should be skipped.
 */
function normalizeItem(it, feedTitle, { fundingFeed = false } = {}) {
  const BLOCKLIST = ['pikmin', 'nintendo', 'mario', 'zelda', 'pokemon', 'playstation', 'xbox', 'fortnite', 'minecraft', 'horror', 'spooky', 'celebrity', 'kardashian']
  const RELEVANCE_KEYWORDS = ['ai', 'artificial intelligence', 'model', 'llm', 'gpt', 'claude', 'gemini', 'llama', 'anthropic', 'openai', 'hugging face', 'api', 'sdk', 'developer', 'software', 'platform', 'cloud', 'data', 'chip', 'gpu', 'nvidia', 'apple intelligence', 'machine learning', 'algorithm', 'automation', 'agent', 'robot', 'autonomous', 'startup', 'funding', 'acquisition', 'ipo', 'regulation', 'policy', 'privacy', 'security', 'cyber', 'compliance', 'tech', 'safety']
  const titleLower = (it.title || '').toLowerCase()

  for (const word of BLOCKLIST) {
    if (hasKeyword(titleLower, word)) return null
  }

  const hasRelevance = RELEVANCE_KEYWORDS.some(kw => hasKeyword(titleLower, kw))
  const FUNDING_KEYWORDS = ['raise', 'raising', 'fund', 'vc', 'venture', 'valuation', 'seed round', 'series a', 'series b', 'series c']
  const isFundingStory = fundingFeed && FUNDING_KEYWORDS.some(kw => hasKeyword(titleLower, kw))
  if (!hasRelevance && !isFundingStory) return null

  const candidateLink = it.link || it.guid || null
  const link = isHttpUrl(candidateLink) ? candidateLink : null
  if (!link) return null

  const content = it['content:encoded'] || it.content || it.contentSnippet || ''
  const pub = it.isoDate || it.pubDate || null
  const parsedDate = pub ? new Date(pub) : null
  const safePubDate = parsedDate && Number.isFinite(parsedDate.getTime()) ? parsedDate.toISOString() : null

  // Keep a feed image only as a fallback. The selected article's own og:image
  // is fetched after candidate selection and takes precedence over RSS thumbnails.
  const mediaImage = firstMediaUrl(it['media:content']) ||
    firstMediaUrl(it['media:thumbnail']) ||
    firstMediaUrl(it.enclosure) ||
    firstMediaUrl(it.image) ||
    firstMediaUrl(it['itunes:image'])

  let bodyImage = null
  if (!mediaImage && content) {
    const imgMatch = content.match(/<img[^>]+(?:src|data-src)=["']([^"']+)["']/i)
    if (imgMatch && imgMatch[1]) bodyImage = imgMatch[1]
    if (!bodyImage) {
      const wpMatch = content.match(/srcset=["']([^"']+)["']/i)
      if (wpMatch && wpMatch[1]) bodyImage = wpMatch[1].split(',')[0].trim().split(/\s+/)[0]
    }
  }

  const imageUrl = mediaImage || bodyImage
  return {
    id: link ? base64urlEncode(link) : null,
    title: it.title || 'Untitled',
    link,
    content,
    pubDate: safePubDate,
    source: feedTitle || null,
    category: categorize(it.title, content),
    imageUrl: isHttpUrl(imageUrl) ? cleanImageUrl(imageUrl) : null,
    authors: it.creator ? [it.creator] : [],
  }
}

/**
 * Fetch and aggregate all configured feeds.
 */
async function fetchAllFeeds() {
  const items = []
  const results = await Promise.allSettled(feeds.map(async feedCfg => ({ feedCfg, feed: await parser.parseURL(feedCfg.url) })))

  results.forEach((result, i) => {
    if (result.status !== 'fulfilled') {
      const reason = result.reason
      console.warn(`Failed to fetch feed ${feeds[i].url}: ${reason && reason.message ? reason.message : reason}`)
      return
    }
    const { feedCfg, feed } = result.value
    const srcTitle = feed.title || feedCfg.title || new URL(feedCfg.url).hostname
    if (!Array.isArray(feed.items)) return
    for (const it of feed.items) {
      const link = it.link || it.guid || null
      if (!link) continue
      const normalized = normalizeItem(it, srcTitle, feedCfg)
      if (normalized && (!feedCfg.onlyCategory || normalized.category === feedCfg.onlyCategory)) items.push(normalized)
    }
  })

  const map = new Map()
  items.sort((a, b) => new Date(b.pubDate || 0) - new Date(a.pubDate || 0))
  for (const it of items) {
    if (!it.link) continue
    if (!map.has(it.link)) map.set(it.link, it)
  }
  const ordered = Array.from(map.values()).sort((a, b) => new Date(b.pubDate || 0) - new Date(a.pubDate || 0))
  await enrichPublisherImages(ordered)
  return ordered
}

async function enrichPublisherImages(items, imageFetcher = fetchArticleMainImage) {
  const candidates = items.filter(item => {
    try {
      const url = new URL(item.link)
      return url.protocol === 'https:' && ARTICLE_IMAGE_HOSTS.has(url.hostname)
    } catch {
      return false
    }
  }).slice(0, 12)

  await Promise.all(candidates.map(async item => {
    try {
      const publisherImage = await imageFetcher(item.link)
      if (publisherImage) item.imageUrl = cleanImageUrl(publisherImage)
    } catch {
      // Preserve the RSS image fallback if publisher metadata is unavailable.
    }
  }))
  return items
}

module.exports = { fetchAllFeeds, normalizeItem, base64urlDecode, base64urlEncode, hasKeyword, extractMetaImage, fetchArticleMainImage, enrichPublisherImages }
