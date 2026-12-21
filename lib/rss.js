const Parser = require('rss-parser')
const feeds = require('../data/feeds')
const { categorize } = require('./categorize')

const parser = new Parser({ timeout: 10000 })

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

// Topic filter shared by feed ingestion and /feed.xml.
// An AI briefing should not carry games, music or lifestyle news, and a bare "tech" or "data"
// in a headline is not enough. A story passes only if it has no blocked word in the title and
// either an AI term in the title, or a broader tech/business term in the title plus an AI term
// in the first part of the body.
const BLOCKLIST = ['pikmin', 'nintendo', 'mario', 'zelda', 'pokemon', 'playstation', 'xbox', 'fortnite', 'minecraft', 'horror', 'spooky', 'celebrity', 'kardashian',
  'game awards', 'album', 'concert', 'soundtrack', 'dj', 'grammy', 'oscars', 'box office', 'netflix series', 'recipe']
const CORE_AI = ['ai', 'artificial intelligence', 'llm', 'gpt', 'claude', 'gemini', 'llama', 'anthropic', 'openai', 'deepseek', 'mistral', 'hugging face', 'machine learning', 'generative', 'chatbot', 'copilot', 'agent', 'agentic', 'robot', 'autonomous', 'nvidia', 'gpu', 'model', 'apple intelligence']
const BROAD_TECH = ['api', 'sdk', 'developer', 'software', 'platform', 'cloud', 'data', 'chip', 'algorithm', 'automation', 'startup', 'funding', 'acquisition', 'ipo', 'regulation', 'policy', 'privacy', 'security', 'cyber', 'compliance', 'tech', 'safety']

function isOnTopic(title, content) {
  const t = (title || '').toLowerCase()
  if (BLOCKLIST.some(w => hasKeyword(t, w))) return false
  if (CORE_AI.some(w => hasKeyword(t, w))) return true
  if (!BROAD_TECH.some(w => hasKeyword(t, w))) return false
  const lead = String(content || '').replace(/<[^>]+>/g, ' ').slice(0, 1200).toLowerCase()
  return CORE_AI.some(w => hasKeyword(lead, w))
}

/**
 * Normalize a feed item into a consistent article object.
 * Returns null if the article should be skipped.
 */
function normalizeItem(it, feedTitle) {
  if (!isOnTopic(it.title, it['content:encoded'] || it.content || it.contentSnippet || '')) return null

  const candidateLink = it.link || it.guid || null
  const link = isHttpUrl(candidateLink) ? candidateLink : null
  if (!link) return null

  const content = it['content:encoded'] || it.content || it.contentSnippet || ''
  const pub = it.isoDate || it.pubDate || null
  const parsedDate = pub ? new Date(pub) : null
  const safePubDate = parsedDate && Number.isFinite(parsedDate.getTime())
    ? parsedDate.toISOString()
    : new Date().toISOString()

  // Try to find an image URL inside the content HTML
  let imageUrl = null

  if (content) {
    const imgMatch = content.match(/<img[^>]+src=["']([^"']+)["']/i)
    if (imgMatch && imgMatch[1]) {
      imageUrl = imgMatch[1]
    }
    
    if (!imageUrl) {
      const wpMatch = content.match(/srcset=["']([^"']+)["']/i)
      if (wpMatch && wpMatch[1]) {
        imageUrl = wpMatch[1].split(' ')[0]
      }
    }
  }

  if (!imageUrl && it.enclosure && it.enclosure.url) {
    imageUrl = it.enclosure.url
  }

  return {
    id: link ? base64urlEncode(link) : null,
    title: it.title || 'Untitled',
    link,
    content,
    pubDate: safePubDate,
    source: feedTitle || null,
    category: categorize(it.title, content),
    imageUrl: isHttpUrl(imageUrl) ? imageUrl : null,
    authors: it.creator ? [it.creator] : []
  }
}

/**
 * Fetch and aggregate all configured feeds.
 */
async function fetchAllFeeds() {
  const items = []

  // Fetch every feed in parallel; one slow or broken feed must not block the others.
  const results = await Promise.allSettled(
    feeds.map(async feedCfg => ({ feedCfg, feed: await parser.parseURL(feedCfg.url) }))
  )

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
      const normalized = normalizeItem(it, srcTitle)
      if (normalized) items.push(normalized)
    }
  })

  const map = new Map()
  items.sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate))
  for (const it of items) {
    if (!it.link) continue
    if (!map.has(it.link)) map.set(it.link, it)
  }

  return Array.from(map.values()).sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate))
}

module.exports = { fetchAllFeeds, base64urlDecode, base64urlEncode, hasKeyword, isOnTopic }
