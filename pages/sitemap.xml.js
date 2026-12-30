import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import { getServerSupabase } from '../lib/supabase'
import { SITE_URL } from '../lib/site'

function xmlEscape(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')
}

function safeLastmod(value) {
  if (!value) return null
  const date = new Date(value)
  return Number.isFinite(date.getTime()) ? date.toISOString().slice(0, 10) : null
}

function postEntries(subdirs, urlPrefix, { requireApproved = false } = {}) {
  const full = path.join(/*turbopackIgnore: true*/ process.cwd(), 'posts', ...subdirs)
  if (!fs.existsSync(full)) return []
  return fs
    .readdirSync(full)
    .filter(f => f.endsWith('.md') && f !== 'README.md')
    .map(f => {
      const { data } = matter(fs.readFileSync(path.join(full, f), 'utf8'))
      if (requireApproved && data.approved !== true) return null
      if (data.status === 'draft') return null
      const lastmod = safeLastmod(data.dateModified || data.date)
      return { loc: `${SITE_URL}${urlPrefix}/${f.replace(/\.md$/, '')}`, lastmod, changefreq: 'monthly', priority: '0.7' }
    })
    .filter(Boolean)
}

function generateSiteMap(articles) {
  // Sections with nothing published yet are left out until they have something to show.
  const guestPosts = postEntries(['guest-posts'], '/guest-post')
  const interviews = postEntries(['interviews'], '/interviews', { requireApproved: true })
  const entries = [
    { loc: SITE_URL, changefreq: 'daily', priority: '1.0' },
    { loc: `${SITE_URL}/daily`, changefreq: 'daily', priority: '0.9' },
    { loc: `${SITE_URL}/topics`, changefreq: 'weekly', priority: '0.8' },
    { loc: `${SITE_URL}/topics/models`, changefreq: 'daily', priority: '0.7' },
    { loc: `${SITE_URL}/topics/tools`, changefreq: 'daily', priority: '0.7' },
    { loc: `${SITE_URL}/topics/business`, changefreq: 'daily', priority: '0.7' },
    { loc: `${SITE_URL}/topics/policy`, changefreq: 'daily', priority: '0.7' },
    { loc: `${SITE_URL}/trackers`, changefreq: 'weekly', priority: '0.8' },
    { loc: `${SITE_URL}/trackers/ai-accountability`, changefreq: 'weekly', priority: '0.7' },
    { loc: `${SITE_URL}/trackers/india-ai-policy`, changefreq: 'daily', priority: '0.8' },
    { loc: `${SITE_URL}/editorial`, changefreq: 'monthly', priority: '0.8' },
    { loc: `${SITE_URL}/blog`, changefreq: 'weekly', priority: '0.8' },
    ...(guestPosts.length ? [{ loc: `${SITE_URL}/guest-post`, changefreq: 'weekly', priority: '0.7' }] : []),
    { loc: `${SITE_URL}/deep-dives`, changefreq: 'weekly', priority: '0.7' },
    { loc: `${SITE_URL}/reviews`, changefreq: 'weekly', priority: '0.8' },
    ...(interviews.length ? [{ loc: `${SITE_URL}/interviews`, changefreq: 'weekly', priority: '0.8' }] : []),
    ...interviews,
    ...postEntries(['reviews'], '/reviews'),
    { loc: `${SITE_URL}/advertise`, changefreq: 'monthly', priority: '0.4' },
    { loc: `${SITE_URL}/pricing`, changefreq: 'monthly', priority: '0.6' },
    { loc: `${SITE_URL}/about`, changefreq: 'monthly', priority: '0.5' },
    { loc: `${SITE_URL}/contact`, changefreq: 'monthly', priority: '0.4' },
    { loc: `${SITE_URL}/editorial-policy`, changefreq: 'monthly', priority: '0.4' },
    { loc: `${SITE_URL}/privacy`, changefreq: 'yearly', priority: '0.2' },
    { loc: `${SITE_URL}/terms`, changefreq: 'yearly', priority: '0.2' },
    { loc: `${SITE_URL}/refund`, changefreq: 'yearly', priority: '0.2' },
    ...postEntries([], '/blog'),
    ...guestPosts,
    ...postEntries(['deep-dives'], '/deep-dives'),
    ...postEntries(['editorials'], '/editorial'),
    ...articles.map(a => ({
      loc: `${SITE_URL}/article/${encodeURIComponent(a.article_id)}`,
      lastmod: safeLastmod(a.published_at || a.generated_at),
      changefreq: 'daily',
      priority: '0.6',
    })),
  ]

  const urls = entries
    .map(e => `  <url>
    <loc>${xmlEscape(e.loc)}</loc>${e.lastmod ? `\n    <lastmod>${e.lastmod}</lastmod>` : ''}
    <changefreq>${e.changefreq}</changefreq>
    <priority>${e.priority}</priority>
  </url>`)
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`
}

export default function SiteMap() {
  return null
}

export async function getServerSideProps({ res }) {
  let articles = []
  try {
    const supabase = getServerSupabase()
    const { data, error } = await supabase.from('pulse_articles')
      .select('article_id, published_at, generated_at')
      .order('published_at', { ascending: false })
      .limit(1000)
    if (error) throw error
    articles = data || []
  } catch (err) {
    console.error('sitemap archive lookup failed:', err && err.message ? err.message : err)
  }
  res.setHeader('Content-Type', 'text/xml; charset=utf-8')
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=600')
  res.write(generateSiteMap(articles.slice(0, 100)))
  res.end()
  return { props: {} }
}
