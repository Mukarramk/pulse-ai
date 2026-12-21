import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import { getServerSupabase } from '../lib/supabase'
import { SITE_URL } from '../lib/site'
import { isOnTopic } from '../lib/rss'

function xmlEscape(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function rfc822(value) {
  const d = value ? new Date(value) : new Date()
  return Number.isFinite(d.getTime()) ? d.toUTCString() : new Date().toUTCString()
}

function postItems(subdirs, urlPrefix) {
  const full = path.join(process.cwd(), 'posts', ...subdirs)
  if (!fs.existsSync(full)) return []
  return fs
    .readdirSync(full)
    .filter(f => f.endsWith('.md') && f !== 'README.md')
    .map(f => {
      const { data } = matter(fs.readFileSync(path.join(full, f), 'utf8'))
      const slug = f.replace(/\.md$/, '')
      return {
        title: data.title || slug,
        link: `${SITE_URL}${urlPrefix}/${slug}`,
        description: data.excerpt || data.seoDescription || '',
        pubDate: rfc822(data.date),
        guid: `${SITE_URL}${urlPrefix}/${slug}`,
      }
    })
}

function generateFeed(posts, articles) {
  const articleItems = articles
    .filter(a => isOnTopic(a.article_title, a.take_email))
    .map(a => ({
    title: a.article_title || 'PulseAI story',
    link: `${SITE_URL}/article/${encodeURIComponent(a.article_id)}`,
    description: a.take_email || a.take || '',
    pubDate: rfc822(a.published_at || a.generated_at),
    guid: `${SITE_URL}/article/${encodeURIComponent(a.article_id)}`,
  }))

  const all = [...posts, ...articleItems]
    .sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate))
    .slice(0, 100)

  const itemsXml = all
    .map(i => `    <item>
      <title>${xmlEscape(i.title)}</title>
      <link>${xmlEscape(i.link)}</link>
      <guid isPermaLink="true">${xmlEscape(i.guid)}</guid>
      <description>${xmlEscape(i.description)}</description>
      <pubDate>${i.pubDate}</pubDate>
    </item>`)
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>PulseAI — The Intelligence &amp; Systems Review</title>
    <link>${SITE_URL}</link>
    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml" />
    <description>AI and tech, curated for busy professionals. Daily analysis, deep dives, and reviews.</description>
    <language>en-in</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${itemsXml}
  </channel>
</rss>`
}

export default function Feed() {
  return null
}

export async function getServerSideProps({ res }) {
  let articles = []
  try {
    const supabase = getServerSupabase()
    const cutoff = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString()
    const { data } = await supabase
      .from('pulse_articles')
      .select('article_id, article_title, take_email, published_at, generated_at')
      .gte('published_at', cutoff)
      .order('published_at', { ascending: false })
      .limit(60)
    articles = data || []
  } catch (err) {
    console.error('feed: article fetch failed', err.message)
  }

  const posts = [
    ...postItems(['reviews'], '/reviews'),
    ...postItems(['deep-dives'], '/deep-dives'),
    ...postItems([], '/blog'),
    ...postItems(['editorials'], '/editorial'),
    ...postItems(['guest-posts'], '/guest-post'),
  ]

  res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8')
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=600')
  res.write(generateFeed(posts, articles))
  res.end()

  return { props: {} }
}
