import Head from 'next/head'
import Link from 'next/link'
import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { ShareBar, RelatedReads } from '../../components/ShareAndRelated'
import { getRelated } from '../../lib/related'
import SignupBox from '../../components/SignupBox'
import SiteChrome from '../../components/SiteChrome'
import { formatDate } from '../../lib/format'
import { SITE_URL } from '../../lib/site'

export default function ReviewPage({ frontmatter, content, related }) {
  return (
    <SiteChrome active="/reviews">
      <Head>
        <title>{frontmatter.seoTitle || `${frontmatter.title} — PulseAI Review`}</title>
        <meta name="description" content={frontmatter.seoDescription || frontmatter.excerpt || 'An independent technology review from PulseAI.'} />
        <meta property="og:type" content="article" />
        <meta property="og:title" content={frontmatter.seoTitle || frontmatter.title} />
        <meta property="og:description" content={frontmatter.seoDescription || frontmatter.excerpt || 'An independent technology review from PulseAI.'} />
        <meta property="og:url" content={`${SITE_URL}/reviews/${frontmatter.slug}`} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={frontmatter.seoTitle || frontmatter.title} />
        <meta name="twitter:description" content={frontmatter.seoDescription || frontmatter.excerpt || 'An independent technology review from PulseAI.'} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'Article',
          name: frontmatter.title,
          headline: frontmatter.title,
          description: frontmatter.seoDescription || frontmatter.excerpt || '',
          datePublished: frontmatter.date,
          dateModified: frontmatter.dateModified || frontmatter.date,
          author: { '@type': 'Organization', name: frontmatter.author || 'PulseAI Editorial Desk' },
          publisher: { '@type': 'Organization', name: 'PulseAI', url: SITE_URL },
          articleSection: frontmatter.productType || 'Technology Reviews',
          mainEntityOfPage: `${SITE_URL}/reviews/${frontmatter.slug}`,
        }) }} />
      </Head>
      <article className="article-shell">
        <Link href="/reviews" className="back-link">← Back to Reviews</Link>
        <div className="category-badge" style={{ marginTop: '22px' }}>{frontmatter.productType || 'Technology review'}</div>
        <h1 className="article-title">{frontmatter.title}</h1>
        <p className="meta" style={{ fontSize: '14px', marginBottom: '24px' }}>
          {formatDate(frontmatter.date)}{frontmatter.author ? ` · By ${frontmatter.author}` : ''}{frontmatter.dateModified && frontmatter.dateModified !== frontmatter.date ? ` · Updated ${formatDate(frontmatter.dateModified)}` : ''}
        </p>
        {frontmatter.excerpt ? <p className="page-lede">{frontmatter.excerpt}</p> : null}
        {frontmatter.method ? <p className="daily-note"><strong>Review basis:</strong> {frontmatter.method}</p> : null}
        {frontmatter.rating ? <p className="daily-note"><strong>PulseAI verdict:</strong> {frontmatter.rating}</p> : null}
        <div className="article-body"><ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown></div>
        <ShareBar url={`${SITE_URL}/reviews/${frontmatter.slug}`} title={frontmatter.title} />
        <SignupBox idPrefix="review" />
        <RelatedReads items={related} />
        <div className="card-footer" style={{ marginTop: '36px' }}>
          <Link href="/reviews" className="read-more">Explore more PulseAI reviews →</Link>
        </div>
      </article>
    </SiteChrome>
  )
}

export async function getStaticPaths() {
  const reviewsDir = path.join(process.cwd(), 'posts', 'reviews')
  if (!fs.existsSync(reviewsDir)) return { paths: [], fallback: false }
  const filenames = fs.readdirSync(reviewsDir).filter(filename => filename.endsWith('.md') && filename !== 'README.md')
  return {
    paths: filenames.map(filename => ({ params: { slug: filename.replace('.md', '') } })),
    fallback: false
  }
}

export async function getStaticProps({ params }) {
  const filePath = path.join(process.cwd(), 'posts', 'reviews', `${params.slug}.md`)
  const fileContents = fs.readFileSync(filePath, 'utf8')
  const { data, content } = matter(fileContents)
  return { props: { frontmatter: JSON.parse(JSON.stringify({ ...data, slug: params.slug })), content, related: getRelated(`/reviews/${params.slug}`) } }
}
