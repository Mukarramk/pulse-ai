// TEMPORARY: removed before review. Reads a fixed list of public feeds; no database, no secrets.
const Parser = require('rss-parser')
const { normalizeItem } = require('../../lib/rss')
const { cleanSourceContent } = require('../../lib/gemini')

const URLS = [
  'https://news.crunchbase.com/feed/',
  'https://entrackr.com/rss',
  'https://entrackr.com/feed',
  'https://inc42.com/feed/',
  'https://siliconangle.com/feed/',
  'https://venturebeat.com/feed/',
  'https://www.finsmes.com/feed',
  'https://tech.eu/feed/',
  'https://www.eu-startups.com/feed/',
  'https://techcrunch.com/category/venture/feed/',
]

export default async function handler(req, res) {
  if (process.env.VERCEL_ENV === 'production') return res.status(404).end()
  const parser = new Parser({ timeout: 10000 })
  const results = await Promise.all(URLS.map(async url => {
    try {
      const feed = await parser.parseURL(url)
      const money = feed.items
        .map(it => normalizeItem(it, feed.title, { fundingFeed: true }))
        .filter(a => a && a.category === 'Money' && Date.now() - Date.parse(a.pubDate) < 72 * 3600e3)
      return { url, ok: true, items: feed.items.length, freshMoney: money.length,
        sample: money.slice(0, 4).map(a => ({ title: a.title, date: a.pubDate, chars: cleanSourceContent(a.content).length })) }
    } catch (err) {
      return { url, ok: false, error: String(err.message || err) }
    }
  }))
  res.status(200).json(results)
}
