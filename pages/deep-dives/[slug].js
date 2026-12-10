import Head from 'next/head'
import Link from 'next/link'
import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import ReactMarkdown from 'react-markdown'
import SiteChrome from '../../components/SiteChrome'
import { getPremiumSession } from '../../lib/session'

export default function DeepDive({ frontmatter, content, isPremium }) {
  return (
    <SiteChrome active="/deep-dives">
      <Head>
        <title>{frontmatter.title} — PulseAI</title>
        <meta name="description" content={frontmatter.excerpt || 'An in-depth PulseAI analysis.'} />
        <meta property="og:title" content={frontmatter.title} />
        {frontmatter.excerpt ? <meta property="og:description" content={frontmatter.excerpt} /> : null}
        <meta property="og:type" content="article" />
      </Head>
      <article className="article-shell">
        <Link href="/deep-dives" className="back-link">← All Deep Dives</Link>
        <div className="category-badge" style={{ marginTop: '22px', background: '#fef3c7', color: '#92400e' }}>
          {isPremium ? 'Deep Dive · Pro' : 'Deep Dive · Member access'}
        </div>
        <h1 className="article-title">{frontmatter.title}</h1>
        <p className="meta" style={{ fontSize: '14px', marginBottom: '24px' }}>
          {frontmatter.date}{frontmatter.author ? ` · By ${frontmatter.author}` : ''}
        </p>
        {frontmatter.excerpt ? <p className="page-lede">{frontmatter.excerpt}</p> : null}
        {isPremium ? (
          <div className="article-body"><ReactMarkdown>{content}</ReactMarkdown></div>
        ) : (
          <section className="empty-publication" aria-labelledby="member-heading">
            <div style={{ fontSize: '40px', marginBottom: '12px' }} aria-hidden="true">🔒</div>
            <h2 id="member-heading">This is a PulseAI Pro Deep Dive.</h2>
            <p>Members get access to our in-depth analysis, alongside the daily briefing and story archive.</p>
            <a href="/#pricing" className="page-button">Explore PulseAI Pro</a>
            <p className="meta" style={{ marginTop: '18px' }}>Already a member? <Link href="/signin" className="read-more">Sign in</Link></p>
          </section>
        )}
      </article>
    </SiteChrome>
  )
}

// Membership is checked on the server. Non-members never receive the article body.
export async function getServerSideProps({ params, req, res }) {
  res.setHeader('Cache-Control', 'private, no-store')
  if (!/^[a-z0-9][a-z0-9-_]*$/i.test(params.slug)) return { notFound: true }
  const filePath = path.join(process.cwd(), 'posts', 'deep-dives', `${params.slug}.md`)
  if (!fs.existsSync(filePath)) return { notFound: true }
  const { data, content } = matter(fs.readFileSync(filePath, 'utf8'))
  const { isPremium } = await getPremiumSession(req)
  return {
    props: {
      frontmatter: JSON.parse(JSON.stringify(data)),
      content: isPremium ? content : null,
      isPremium,
    },
  }
}
