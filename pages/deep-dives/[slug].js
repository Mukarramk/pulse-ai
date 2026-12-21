import Head from 'next/head'
import Link from 'next/link'
import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import ReactMarkdown from 'react-markdown'
import SignupBox from '../../components/SignupBox'
import SiteChrome from '../../components/SiteChrome'
import { getPremiumSession } from '../../lib/session'
import { formatDate, readingMinutes, outline } from '../../lib/format'

export default function DeepDive({ frontmatter, content, isPremium, minutes, headings, slug, related }) {
  const seoTitle = frontmatter.seoTitle || `${frontmatter.title} — PulseAI`
  const seoDescription = frontmatter.seoDescription || frontmatter.excerpt || 'An in-depth PulseAI analysis.'
  const canonicalUrl = `https://www.pulseaibrief.com/deep-dives/${slug}`
  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: frontmatter.title,
    description: seoDescription,
    datePublished: frontmatter.date,
    dateModified: frontmatter.dateModified || frontmatter.date,
    author: {
      '@type': 'Organization',
      name: frontmatter.author || 'PulseAI',
    },
    publisher: {
      '@type': 'Organization',
      name: 'PulseAI',
      url: 'https://www.pulseaibrief.com/',
    },
    mainEntityOfPage: canonicalUrl,
    articleSection: 'Deep Dives',
    inLanguage: 'en',
  }

  return (
    <SiteChrome active="/deep-dives">
      <Head>
        <title>{seoTitle}</title>
        <meta name="description" content={seoDescription} />
        <link rel="canonical" href={canonicalUrl} />
        <meta property="og:title" content={seoTitle} />
        <meta property="og:description" content={seoDescription} />
        <meta property="og:type" content="article" />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="article:published_time" content={frontmatter.date} />
        {frontmatter.dateModified ? <meta property="article:modified_time" content={frontmatter.dateModified} /> : null}
        <meta name="twitter:card" content="summary" />
        <meta name="twitter:title" content={seoTitle} />
        <meta name="twitter:description" content={seoDescription} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema).replace(/</g, '\\u003c') }}
        />
      </Head>
      <article className="article-shell">
        <Link href="/deep-dives" className="back-link">← All Deep Dives</Link>
        <div className="category-badge" style={{ marginTop: '22px', background: '#fef3c7', color: '#92400e' }}>
          {frontmatter.series ? `${frontmatter.series} · ` : ''}{isPremium ? 'Deep Dive · Pro' : 'Deep Dive · Member access'}
        </div>
        <h1 className="article-title">{frontmatter.title}</h1>
        <p className="meta" style={{ fontSize: '14px', marginBottom: '24px' }}>
          {formatDate(frontmatter.date)}{frontmatter.author ? ` · By ${frontmatter.author}` : ''} · {minutes} min read
        </p>
        {frontmatter.excerpt ? <p className="page-lede">{frontmatter.excerpt}</p> : null}
        {isPremium ? (
          <div className="article-body"><ReactMarkdown>{content}</ReactMarkdown></div>
        ) : (
          <section className="deep-dive-gate" aria-labelledby="member-heading">
            {frontmatter.publicSummary ? (
              <div className="article-public-summary">
                <ReactMarkdown>{frontmatter.publicSummary}</ReactMarkdown>
              </div>
            ) : null}
            {headings.length > 0 && (
              <>
                <h2 className="gate-outline-title">In this Deep Dive</h2>
                <ol className="gate-outline">
                  {headings.map(h => <li key={h}>{h}</li>)}
                </ol>
              </>
            )}
            <div className="gate-cta">
              <h2 id="member-heading">Read the full analysis with PulseAI Pro</h2>
              <p>Pro members read every Deep Dive and get the ad-free daily brief. The first month is free.</p>
              <a href="/#pricing" className="page-button">See PulseAI Pro</a>
              <p className="gate-free-alt meta">Not ready for Pro? The free daily brief is a good place to start.</p>
              <SignupBox idPrefix="deepdive" compact heading="Get the free daily brief" sub="One email a day with the stories that matter. Free, no card." />
              <p className="meta gate-signin">Already a member? <Link href="/signin" className="read-more">Sign in</Link></p>
            </div>
          </section>
        )}
        {related && related.length > 0 && (
          <aside className="series-more" aria-labelledby="series-more-heading">
            <h2 id="series-more-heading">More from {frontmatter.series}</h2>
            <ul>
              {related.map(r => (
                <li key={r.slug}>
                  <Link href={`/deep-dives/${r.slug}`}>{r.title}</Link>
                  <span className="meta"> · {formatDate(r.date)}</span>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </article>
    </SiteChrome>
  )
}

// Membership is checked on the server. Non-members never receive the article body.
// A separately authored public synopsis gives search engines and readers useful context
// without exposing the Pro article text.
export async function getServerSideProps({ params, req, res }) {
  res.setHeader('Cache-Control', 'private, no-store')
  if (!/^[a-z0-9][a-z0-9-_]*$/i.test(params.slug)) return { notFound: true }
  const filePath = path.join(process.cwd(), 'posts', 'deep-dives', `${params.slug}.md`)
  if (!fs.existsSync(filePath)) return { notFound: true }
  const { data, content } = matter(fs.readFileSync(filePath, 'utf8'))
  const { isPremium } = await getPremiumSession(req)
  // Other pieces in the same series: titles and dates only, never body text.
  let related = []
  if (data.series) {
    const dir = path.join(process.cwd(), 'posts', 'deep-dives')
    related = fs.readdirSync(dir)
      .filter(f => f.endsWith('.md') && f !== `${params.slug}.md`)
      .map(f => ({ slug: f.replace('.md', ''), ...matter(fs.readFileSync(path.join(dir, f), 'utf8')).data }))
      .filter(p => p.series === data.series)
      .sort((a, b) => (a.seriesEpisode || 999) - (b.seriesEpisode || 999))
      .slice(0, 5)
      .map(p => ({ slug: p.slug, title: p.title, date: p.date }))
  }
  return {
    props: {
      frontmatter: JSON.parse(JSON.stringify(data)),
      content: isPremium ? content : null,
      isPremium,
      slug: params.slug,
      related: JSON.parse(JSON.stringify(related)),
      minutes: readingMinutes(content),
      // Section titles only, never body text, so non-members see what the piece covers.
      headings: isPremium ? [] : outline(content),
    },
  }
}
