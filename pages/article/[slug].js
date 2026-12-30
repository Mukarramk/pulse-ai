import { cleanImageUrl, responsiveImage } from '../../lib/images'
import Head from 'next/head'
import Link from 'next/link'
import { TOPIC_BY_CATEGORY, TOPIC_NAMES } from '../../lib/topics'
import { getServerSupabase } from '../../lib/supabase'
import { storyParagraphs, excerpt } from '../../lib/format'
import { isArticleId } from '../../lib/article-id'
import { safeUrl } from '../../lib/email-utils'
import { publisher } from '../../lib/schema'
import SiteChrome from '../../components/SiteChrome'
import SignupBox from '../../components/SignupBox'
import AdSlot from '../../components/AdSlot'
import { SITE_URL } from '../../lib/site'

// JSON for a <script type="application/ld+json"> tag; '<' is escaped so text can never close the tag.
const jsonLd = obj => JSON.stringify(obj).replace(/</g, '\\u003c')

export default function ArticlePage({ article }) {
  if (!article) {
    return (
      <SiteChrome active="/daily">
        <div className="container">
          <h1 className="article-title">Story not found</h1>
          <p>This PulseAI story is not available in the archive.</p>
          <p><Link href="/daily" className="back-link">← Back to Daily Pulse</Link></p>
        </div>
      </SiteChrome>
    )
  }

  const paragraphs = storyParagraphs(article.story)
  return (
    <>
      <Head>
        <title>{`${article.title} — PulseAI`}</title>
        <meta name="description" content={article.description || article.title} />
        <meta property="og:title" content={article.title} />
        <meta property="og:description" content={article.description || 'Read the curated story on PulseAI'} />
        <meta property="og:type" content="article" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({
          '@context': 'https://schema.org',
          '@type': 'NewsArticle',
          headline: String(article.title).slice(0, 110),
          description: article.description || article.title,
          datePublished: article.publishedIso || undefined,
          dateModified: article.publishedIso || undefined,
          image: article.imageUrl ? [article.imageUrl] : undefined,
          articleSection: article.category,
          isAccessibleForFree: !article.isLocked,
          author: { '@type': 'Organization', name: 'PulseAI Editorial Desk', url: SITE_URL },
          publisher: publisher(),
          mainEntityOfPage: article.slug ? `${SITE_URL}/article/${encodeURIComponent(article.slug)}` : undefined,
        }) }} />
      </Head>
      <SiteChrome active="/daily">
        <div className="article-page-back"><Link href="/daily" className="back-link">← Back to Daily Pulse</Link></div>
        <article className="article-shell">
          <div className="category-badge" style={{ marginBottom: '16px' }}>{article.category}</div>
          {TOPIC_BY_CATEGORY[article.category] ? (
            <p className="meta" style={{ marginBottom: '16px' }}>
              <Link href={`/topics/${TOPIC_BY_CATEGORY[article.category]}`} className="read-more">More on {TOPIC_NAMES[TOPIC_BY_CATEGORY[article.category]]} →</Link>
            </p>
          ) : null}
          <h1 className="article-title">{article.title}</h1>
          <p className="meta" style={{ fontSize: '14px', marginBottom: '28px', color: 'var(--muted)' }}>
            PulseAI News · {article.dateLabel}{article.source ? ' · Source: ' + article.source : ''}
          </p>

          {article.imageUrl ? (
            <div style={{ width: '100%', maxHeight: '400px', overflow: 'hidden', borderRadius: '12px', marginBottom: '32px', background: '#f1f5f9' }}>
              <img {...responsiveImage(article.imageUrl, [640, 960, 1280], '(max-width: 800px) 100vw, 720px')} alt={`Story image for: ${article.title}`} fetchPriority="high" style={{ width: '100%', height: 'auto', display: 'block', objectFit: 'cover' }} />
            </div>
          ) : null}

          {article.isLocked ? (
            <section className="deep-dive-gate" aria-labelledby="archive-heading">
              <h2 id="archive-heading">This story is in the PulseAI archive</h2>
              <p>Today’s curated news is free to read. PulseAI Pro members can access the complete story archive.</p>
              <a href="/#pricing" className="page-button">Explore PulseAI Pro</a>
              <p className="meta" style={{ marginTop: '16px' }}>Already a member? <Link href="/signin" className="read-more">Sign in</Link></p>
            </section>
          ) : article.story ? (
            <>
              <div className="article-body" style={{ fontSize: '18px', lineHeight: '1.85', color: 'var(--text, #333)' }}>
                {paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
              </div>
              <AdSlot variant="inline" placement="article" slotId={process.env.NEXT_PUBLIC_ADSENSE_SLOT_ARTICLE} />
            </>
          ) : (
            <section className="empty-publication">
              <h2>This earlier story is being added to the new PulseAI format.</h2>
              {article.legacySummary ? <p>{article.legacySummary}</p> : <p>The original story details are being reviewed for the permanent archive.</p>}
            </section>
          )}

          {article.sourceUrl ? (
            <section style={{ marginTop: '48px', paddingTop: '24px', borderTop: '1px solid var(--border)' }}>
              <p className="eyebrow">Source &amp; Further Reading</p>
              <p className="meta">This is the publisher’s original reporting. PulseAI’s curated coverage is written independently.</p>
              <a className="source-link" href={article.sourceUrl} target="_blank" rel="noopener noreferrer" style={{ padding: '12px 20px', display: 'inline-block' }}>
                Visit {article.source || 'original publisher'} ↗
              </a>
            </section>
          ) : null}
          <SignupBox idPrefix="story" />
        </article>
      </SiteChrome>
    </>
  )
}

export async function getServerSideProps({ params, req, res }) {
  res.setHeader('Cache-Control', 'private, no-store')
  const slug = typeof params.slug === 'string' ? params.slug : ''
  if (!isArticleId(slug)) return { notFound: true }

  try {
    const supabase = getServerSupabase()
    const { data, error } = await supabase
      .from('pulse_articles')
      .select('article_id, article_title, source, source_url, category, story, take_email, image_url, published_at, generated_at')
      .eq('article_id', slug)
      .maybeSingle()

    if (error) throw error
    if (!data) return { notFound: true }

    const publishedAt = new Date(data.published_at || data.generated_at).getTime()
    // Stories stay free to read for everyone, so search engines can index and rank every one of them.
    const isLocked = false
    const visibleStory = isLocked ? null : data.story

    return {
      props: {
        article: {
          slug: data.article_id,
          publishedIso: Number.isFinite(publishedAt) ? new Date(publishedAt).toISOString() : null,
          title: data.article_title,
          source: data.source || '',
          sourceUrl: safeUrl(data.source_url),
          category: data.category,
          story: visibleStory || null,
          legacySummary: !isLocked && !data.story ? storyParagraphs(data.take_email).join(' ') || null : null,
          description: visibleStory ? excerpt(storyParagraphs(visibleStory).join(' ')) : 'A curated PulseAI news story.',
          imageUrl: safeUrl(cleanImageUrl(data.image_url)) || null,
          dateLabel: new Date(data.published_at || data.generated_at).toLocaleDateString('en-IN', {
            weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Kolkata'
          }),
          isLocked,
        }
      }
    }
  } catch (err) {
    console.error('article archive lookup failed:', err && err.message ? err.message : err)
    return { notFound: true }
  }
}
