import Head from 'next/head'
import Link from 'next/link'
import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import SiteChrome from '../../components/SiteChrome'
import { formatDate } from '../../lib/format'
import { buildCollectionSchema, serializeJsonLd } from '../../lib/collection-schema'

export default function BlogIndex({ posts }) {
  const collectionSchema = buildCollectionSchema({
    name: 'PulseAI Blog',
    description: 'Original articles, explainers and practical analysis from the PulseAI editorial team.',
    path: '/blog',
    items: posts.map(post => ({ name: post.title, url: `https://www.pulseaibrief.com/blog/${post.slug}` })),
  })
  return (
    <SiteChrome active="/blog">
      <Head>
        <title>Blog — PulseAI</title>
        <meta name="description" content="Original articles, explainers and practical analysis from the PulseAI editorial team." />
        <meta property="og:title" content="Blog — PulseAI" />
        <meta property="og:description" content="Original articles, explainers and practical analysis from the PulseAI editorial team." />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(collectionSchema) }} />
      </Head>
      <section className="page-hero">
        <p className="eyebrow">The PulseAI blog</p>
        <h1 className="page-title">Ideas, explained with clarity.</h1>
        <p className="page-lede">Original articles, explainers and practical analysis from PulseAI. We look beyond the daily news cycle to explore the technology, decisions and developments shaping the way we work and live.</p>
      </section>
      {posts.length ? (
        <section className="daily-list-section" aria-label="PulseAI articles">
          <div className="grid">
            {posts.map(post => (
              <article className="card" key={post.slug}>
                <div className="category-badge">PulseAI Blog</div>
                <h2 className="card-title"><Link href={`/blog/${post.slug}`}>{post.title}</Link></h2>
                <p className="meta">{formatDate(post.date)}{post.author ? ` · By ${post.author}` : ''}</p>
                {post.excerpt ? <p className="summary">{post.excerpt}</p> : null}
                <div className="card-footer"><Link href={`/blog/${post.slug}`} className="read-more">Read article →</Link></div>
              </article>
            ))}
          </div>
        </section>
      ) : (
        <section className="empty-publication">
          <span className="eyebrow">Blog archive</span>
          <h2>Fresh perspectives are in the works.</h2>
          <p>Our original articles and explainers will appear here. For contributions from independent writers and industry voices, visit Guest Post.</p>
          <Link href="/guest-post" className="page-button">Explore Guest Post</Link>
        </section>
      )}
    </SiteChrome>
  )
}

export async function getStaticProps() {
  const postsDir = path.join(process.cwd(), 'posts')
  const filenames = fs.readdirSync(postsDir)
  const posts = filenames
    .filter(filename => filename.endsWith('.md'))
    .map(filename => {
      const filePath = path.join(postsDir, filename)
      const fileContents = fs.readFileSync(filePath, 'utf8')
      const { data } = matter(fileContents)
      return { slug: filename.replace('.md', ''), ...data }
    })
  posts.sort((a, b) => new Date(b.date) - new Date(a.date))
  return { props: { posts: JSON.parse(JSON.stringify(posts)) } }
}
