import Head from 'next/head'
import Link from 'next/link'
import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import SiteChrome from '../../components/SiteChrome'
import { formatDate } from '../../lib/format'
import { buildCollectionSchema, serializeJsonLd } from '../../lib/collection-schema'

export default function DeepDivesIndex({ posts }) {
  const collectionSchema = buildCollectionSchema({
    name: 'PulseAI Deep Dives',
    description: 'In-depth analysis of important AI and technology developments for professionals.',
    path: '/deep-dives',
    items: posts.map(post => ({ name: post.title, url: `https://www.pulseaibrief.com/deep-dives/${post.slug}` })),
  })
  return (
    <SiteChrome active="/deep-dives">
      <Head>
        <title>Deep Dives — PulseAI Pro</title>
        <meta name="description" content="In-depth analysis of important AI and technology developments for professionals." />
        <meta property="og:title" content="Deep Dives — PulseAI Pro" />
        <meta property="og:description" content="In-depth analysis of important AI and technology developments for professionals." />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(collectionSchema) }} />
      </Head>
      <section className="page-hero">
        <p className="eyebrow">For readers who want to go deeper</p>
        <h1 className="page-title">Understand the forces shaping what comes next.</h1>
        <p className="page-lede">Long-form analysis that goes beyond the headline to examine the technology, business implications, evidence and unanswered questions. A PulseAI Pro benefit.</p>
      </section>
      {posts.length ? (
        <section className="daily-list-section" aria-label="Deep Dive articles">
          <div className="grid">
            {posts.map(post => (
              <article className="card" key={post.slug}>
                <div className="category-badge" style={{ background: '#fef3c7', color: '#92400e' }}>{post.series ? `${post.series} · Deep Dive` : 'PulseAI Pro · Deep Dive'}</div>
                <h2 className="card-title"><Link href={`/deep-dives/${post.slug}`}>{post.title}</Link></h2>
                <p className="meta">{formatDate(post.date)}{post.author ? ` · By ${post.author}` : ''}</p>
                {post.excerpt ? <p className="summary">{post.excerpt}</p> : null}
                <div className="card-footer"><Link href={`/deep-dives/${post.slug}`} className="read-more">Explore analysis →</Link></div>
              </article>
            ))}
          </div>
        </section>
      ) : (
        <section className="empty-publication">
          <span className="eyebrow">Deep Dive library</span>
          <h2>The next in-depth analysis is in preparation.</h2>
          <p>There are no published Deep Dives in the library yet. In the meantime, explore the latest Daily Pulse and monthly editorial.</p>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <Link href="/daily" className="page-button">Read Daily Pulse</Link>
            <Link href="/editorial" className="page-button">Monthly Editorial</Link>
          </div>
        </section>
      )}
    </SiteChrome>
  )
}

export async function getStaticProps() {
  const postsDir = path.join(process.cwd(), 'posts', 'deep-dives')
  if (!fs.existsSync(postsDir)) return { props: { posts: [] } }
  const filenames = fs.readdirSync(postsDir).filter(filename => filename.endsWith('.md'))
  const posts = filenames.map(filename => {
    const filePath = path.join(postsDir, filename)
    const { data } = matter(fs.readFileSync(filePath, 'utf8'))
    return { slug: filename.replace('.md', ''), ...data }
  })
  posts.sort((a, b) => new Date(b.date) - new Date(a.date))
  return { props: { posts: JSON.parse(JSON.stringify(posts)) } }
}
