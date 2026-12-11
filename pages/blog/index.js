import Head from 'next/head'
import Link from 'next/link'
import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import SiteChrome from '../../components/SiteChrome'
import { formatDate } from '../../lib/format'

export default function BlogIndex({ posts }) {
  return (
    <SiteChrome active="/blog">
      <Head>
        <title>Guest Blog — PulseAI</title>
        <meta name="description" content="Perspectives and original contributions from writers exploring AI, technology and their impact." />
        <meta property="og:title" content="Guest Blog — PulseAI" />
        <meta property="og:description" content="Perspectives and original contributions from writers exploring AI, technology and their impact." />
      </Head>
      <section className="page-hero">
        <p className="eyebrow">Guest contributions</p>
        <h1 className="page-title">Ideas from across the AI community.</h1>
        <p className="page-lede">Guest Blog is PulseAI’s space for outside contributors to share informed perspectives, practical experience and original analysis.</p>
      </section>
      {posts.length ? (
        <section className="daily-list-section" aria-label="Guest articles">
          <div className="grid">
            {posts.map(post => (
              <article className="card" key={post.slug}>
                <div className="category-badge">Guest Blog</div>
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
          <span className="eyebrow">Guest Blog archive</span>
          <h2>New perspectives are on the way.</h2>
          <p>There are no guest articles published yet. Visit again soon, or contact us if you would like to propose a contribution.</p>
          <Link href="/contact" className="page-button">Contact the team</Link>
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
