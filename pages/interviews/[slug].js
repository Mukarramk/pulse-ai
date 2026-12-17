import Head from 'next/head'
import Link from 'next/link'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import SiteChrome from '../../components/SiteChrome'
import { formatDate } from '../../lib/format'
import { SITE_URL } from '../../lib/site'
import { listInterviews, getInterview } from '../../lib/interviews'

// JSON-LD must not be able to close the script tag.
function jsonLd(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c')
}

export default function InterviewPage({ frontmatter: f, content }) {
  const url = `${SITE_URL}/interviews/${f.slug}`
  const description = f.seoDescription || f.excerpt || `A Seven Questions interview with ${f.guest} from PulseAI.`
  const title = f.seoTitle || `${f.title} — PulseAI`
  const guestLine = [f.role, f.company].filter(Boolean).join(', ')

  return (
    <SiteChrome active="/interviews">
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={url} />
        <meta property="og:type" content="article" />
        <meta property="og:title" content={f.seoTitle || f.title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={url} />
        {f.photo ? <meta property="og:image" content={f.photo} /> : null}
        <meta name="twitter:card" content={f.photo ? 'summary_large_image' : 'summary'} />
        <meta name="twitter:title" content={f.seoTitle || f.title} />
        <meta name="twitter:description" content={description} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: f.title,
          description,
          datePublished: f.date,
          dateModified: f.dateModified || f.date,
          author: { '@type': 'Organization', name: 'PulseAI Editorial Desk' },
          publisher: { '@type': 'Organization', name: 'PulseAI', url: SITE_URL },
          articleSection: 'Interviews',
          mainEntityOfPage: url,
          about: {
            '@type': 'Person',
            name: f.guest,
            ...(f.role ? { jobTitle: f.role } : {}),
            ...(f.company ? { worksFor: { '@type': 'Organization', name: f.company } } : {}),
            ...(f.links.length ? { sameAs: f.links.map(l => l.url) } : {}),
          },
        }) }} />
      </Head>
      <article className="article-shell">
        <Link href="/interviews" className="back-link">← Back to Interviews</Link>
        <div className="category-badge" style={{ marginTop: '22px' }}>Seven Questions</div>
        <h1 className="article-title">{f.title}</h1>
        <p className="meta" style={{ fontSize: '14px', marginBottom: '24px' }}>
          {formatDate(f.date)}{f.dateModified && f.dateModified !== f.date ? ` · Updated ${formatDate(f.dateModified)}` : ''}
        </p>
        {f.excerpt ? <p className="page-lede">{f.excerpt}</p> : null}
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center', margin: '24px 0 8px', padding: '18px 20px', background: 'var(--card)', border: '1px solid var(--border)', borderRadius: '4px' }}>
          {f.photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={f.photo} alt={f.guest} width="72" height="72" loading="lazy" referrerPolicy="no-referrer" style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: '50%', flex: '0 0 auto' }} />
          ) : null}
          <div>
            <div style={{ fontWeight: 700, fontSize: '17px' }}>{f.guest}</div>
            {guestLine ? <div className="meta" style={{ marginTop: 2 }}>{guestLine}</div> : null}
            {f.links.length ? (
              <div style={{ marginTop: 8, display: 'flex', gap: '14px', flexWrap: 'wrap', fontSize: '14px' }}>
                {f.links.map(l => <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer nofollow">{l.label} ↗</a>)}
              </div>
            ) : null}
          </div>
        </div>
        <div className="article-body"><ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown></div>
        <div className="card-footer" style={{ marginTop: '36px', display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
          <Link href="/interviews" className="read-more">More Seven Questions interviews →</Link>
          <Link href="/contact" className="read-more">Be our next guest →</Link>
        </div>
      </article>
    </SiteChrome>
  )
}

export async function getStaticPaths() {
  return {
    paths: listInterviews().map(i => ({ params: { slug: i.slug } })),
    fallback: false,
  }
}

export async function getStaticProps({ params }) {
  const interview = getInterview(params.slug)
  if (!interview) return { notFound: true }
  return { props: interview }
}
