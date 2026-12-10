import Head from 'next/head'
import Link from 'next/link'
import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import ReactMarkdown from 'react-markdown'
import { getPremiumSession } from '../../lib/session'

export default function DeepDive({ frontmatter, content, isPremium }) {
  return (
    <>
      <Head>
        <title>{frontmatter.title} — PulseAI</title>
        <meta name="description" content={frontmatter.excerpt} />
        <meta property="og:title" content={frontmatter.title} />
        <meta property="og:description" content={frontmatter.excerpt} />
        <meta property="og:type" content="article" />
      </Head>

      <div className="container">
        <header className="header">
          <Link href="/" className="logo">
            <span className="logo-mark">P</span>
            <span className="logo-text">PulseAI</span>
          </Link>
          <Link href="/deep-dives" className="back-link">← All Deep Dives</Link>
        </header>

        <article className="article-shell">
          <div className="category-badge" style={{ marginBottom: '16px', background: '#fef3c7', color: '#d97706' }}>
            {isPremium ? 'Deep Dive · Pro' : '🔒 Deep Dive · Premium'}
          </div>

          <h1 className="article-title">{frontmatter.title}</h1>

          <p className="meta" style={{ fontSize: '14px', marginBottom: '28px', color: 'var(--muted)' }}>
            {frontmatter.date} · By {frontmatter.author}
          </p>

          <div style={{ fontSize: '17px', lineHeight: '1.7', color: '#444', marginBottom: '32px', fontStyle: 'italic' }}>
            {frontmatter.excerpt}
          </div>

          {isPremium ? (
            <div className="article-body">
              <ReactMarkdown>{content}</ReactMarkdown>
            </div>
          ) : (
            <div
              style={{
                background: 'linear-gradient(135deg, #f0f4ff, #faf5ff)',
                border: '2px solid #2563eb',
                borderRadius: '16px',
                padding: '48px 32px',
                textAlign: 'center',
                marginTop: '32px',
              }}
            >
              <div style={{ fontSize: '48px', marginBottom: '16px' }} aria-hidden="true">🔒</div>
              <h2 style={{ fontSize: '24px', fontWeight: 800, margin: '0 0 12px 0', color: '#0a0a0a' }}>
                This is a PulseAI Pro Deep Dive
              </h2>
              <p style={{ fontSize: '16px', lineHeight: 1.6, color: '#666', margin: '0 auto 28px', maxWidth: '480px' }}>
                Weekly deep analysis of the biggest AI and tech stories — for founders, engineers, and PMs who need to understand what's really happening.
              </p>
              <a
                href="/#pricing"
                style={{
                  display: 'inline-block',
                  background: '#2563eb',
                  color: 'white',
                  padding: '16px 32px',
                  borderRadius: '10px',
                  textDecoration: 'none',
                  fontWeight: 700,
                  fontSize: '16px',
                }}
              >
                Start 1-Month Free Trial →
              </a>
              <p style={{ fontSize: '14px', color: '#666', margin: '20px 0 0 0' }}>
                Already a member? <Link href="/signin" style={{ color: '#2563eb', fontWeight: 700 }}>Sign in</Link>
              </p>
              <p style={{ fontSize: '13px', color: '#999', margin: '8px 0 0 0' }}>
                Ad-free newsletter · Full archive · Weekly Deep Dives
              </p>
            </div>
          )}
        </article>
      </div>
    </>
  )
}

// Rendered per request so membership is checked on the server. A visitor who is not an active
// member never receives the article body: it is not in the HTML and not in the page data.
export async function getServerSideProps({ params, req, res }) {
  res.setHeader('Cache-Control', 'private, no-store')

  // Slugs come from the URL, so only allow plain file names.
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
